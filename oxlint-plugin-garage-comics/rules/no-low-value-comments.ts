// Ported from t3code (MIT, T3 Tools Inc.): oxlint-plugin-t3code/rules/no-low-value-comments.ts
// oxlint-disable sonarjs/super-linear-regex, sonarjs/regex-complexity -- each pattern runs on one short comment or source line.
import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const TS_FILE_PATTERN = /\.[cm]?tsx?$/u;

const DIRECTIVE_PATTERN =
  /^\s*(?:(?:oxlint|eslint)-|@ts-|prettier-ignore|biome-ignore|c8 |istanbul |#(?:end)?region)/u;

const DIVIDER_LINE_PATTERN = /^(?:(?:[-=*#~_/+]{3,}.*)|(?:.*[-=*#~_]{3,}))$/u;
const TEST_STEP_PATTERN = /^(?:arrange|act|assert|given|when|then)\s*[:.]?$/iu;
const TASK_MARKER_PATTERN = /\b(?:TODO|FIXME|XXX|HACK)\b/u;

// `regression: #123` and `quarantine: #123` test markers exist to carry the number.
const TEST_MARKER_PATTERN = /^\s*(?:regression|quarantine):/u;
const TASK_LINK_PATTERN = /#\d+|https?:\/\//u;

// `owner/repo#123` names an external tracker; a bare `#123` is our own history.
const BARE_ISSUE_REF_PATTERN = /(?<![\w/&#-])#[1-9]\d{2,4}(?![\w-])/u;
const CODE_SPAN_PATTERN = /`[^`]*`/gu;

// Past this, the reason needs cutting, not more context.
const MAX_COMMENT_LINES = 4;

const LICENSE_PATTERN =
  /(?:^!)|@license|\bcopyright\b|\bSPDX-License-Identifier\b/iu;

const JSDOC_TYPE_PATTERN = /^@(?:param|returns?|type|typedef)\s+\{/u;
const EMPTY_JSDOC_TAG_PATTERN = /^@(?:param(?:\s+\[?[\w$.]+\]?)?|returns?)$/u;

const COMMENTED_CODE_PATTERN =
  /^(?:(?:(?:const|let|var)\s+[\w${}[\], ]+=.*|import\s.+\sfrom\s+["'].+["']|(?:await\s+|return\s+)?[\w$.]+\(.*\)|[\w$.[\]]+\s*=\s*.+);|(?:if|for|while|switch)\s*\(.*\)\s*\{|\}(?:\s*else\s*\{)?)$/u;

const DECLARATION_PATTERN =
  /^\s*(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:static\s+)?(?:readonly\s+)?(?:(?:const|let|var|function\*?|class|interface|type|enum)\s+)?(?<name>[A-Za-z_$][\w$]*)\s*[?!]?\s*[:=(<{]/u;

const FILLER_WORDS = new Set(
  "a an the of for to in on at by with from and or is are be this that it its as get set return create new current value given whether".split(
    " "
  )
);

const stem = (word: string) =>
  word.length > 3 ? word.replace(/(?<last>[^s])s$/u, "$<last>") : word;

const words = (text: string) =>
  (text.toLowerCase().match(/[a-z0-9]+/gu) ?? []).flatMap((word) => {
    const stemmed = FILLER_WORDS.has(word) ? "" : stem(word);

    return stemmed === "" || FILLER_WORDS.has(stemmed) ? [] : [stemmed];
  });

const identifierWords = (name: string) =>
  words(
    name
      .replaceAll(/(?<lower>[a-z0-9])(?<upper>[A-Z])/gu, "$<lower> $<upper>")
      .replaceAll(/(?<run>[A-Z]+)(?<word>[A-Z][a-z])/gu, "$<run> $<word>")
  );

const commentLines = (comment: ESTree.Comment) =>
  comment.value
    .split("\n")
    .map((line) => line.replace(/^\s*\*?\s?/u, "").trim())
    .filter((line) => line !== "");

interface CommentGroup {
  first: ESTree.Comment;
  last: ESTree.Comment;
  text: string;
  lines: string[];
  isLine: boolean;
  isOwnLine: boolean;
}

interface Check {
  applies: (group: CommentGroup) => boolean;
  message: string;
}

export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Reject comments that only repeat the code, divide sections, or narrate tests.",
    },
  },
  create(context) {
    const { sourceCode } = context;
    const isTypeScript = TS_FILE_PATTERN.test(context.filename);

    const isOwnLine = (comment: ESTree.Comment) =>
      (sourceCode.lines[comment.loc.start.line - 1] ?? "")
        .slice(0, comment.loc.start.column)
        .trim() === "";

    const restatesNextName = ({ last, lines }: CommentGroup) => {
      const name = DECLARATION_PATTERN.exec(
        sourceCode.lines[last.loc.end.line] ?? ""
      )?.groups?.name;

      if (name === undefined || lines.some((line) => line.startsWith("@"))) {
        return false;
      }

      const content = words(lines.join(" "));
      const nameWords = new Set(identifierWords(name));

      return (
        content.length > 0 &&
        content.length <= 6 &&
        content.every((word) => nameWords.has(word))
      );
    };

    const checks: Check[] = [
      {
        applies: ({ lines }) =>
          lines.some((line) => DIVIDER_LINE_PATTERN.test(line)),
        message:
          "Drop the section divider; split the file or let the code's structure show the grouping.",
      },
      {
        applies: ({ isLine, lines }) =>
          isLine &&
          lines.length === 1 &&
          TEST_STEP_PATTERN.test(lines[0] ?? ""),
        message: "Drop the test step label.",
      },
      {
        applies: ({ text }) =>
          TASK_MARKER_PATTERN.test(text) && !TASK_LINK_PATTERN.test(text),
        message: "Link the issue that tracks this, or drop the marker.",
      },
      {
        applies: ({ text }) =>
          !TASK_MARKER_PATTERN.test(text) &&
          !TEST_MARKER_PATTERN.test(text) &&
          BARE_ISSUE_REF_PATTERN.test(text.replaceAll(CODE_SPAN_PATTERN, "")),
        message:
          "Drop the PR or issue number; git history records it. Keep the reason.",
      },
      {
        applies: ({ lines }) =>
          isTypeScript && lines.some((line) => JSDOC_TYPE_PATTERN.test(line)),
        message: "Drop the JSDoc type; TypeScript already has it.",
      },
      {
        applies: ({ lines }) =>
          lines.some((line) => EMPTY_JSDOC_TAG_PATTERN.test(line)),
        message: "Drop the JSDoc tag that has no description.",
      },
      {
        applies: ({ isLine, lines }) =>
          isLine && lines.every((line) => COMMENTED_CODE_PATTERN.test(line)),
        message: "Delete commented-out code; git keeps the history.",
      },
      {
        applies: (group) => group.isOwnLine && restatesNextName(group),
        message:
          "Drop the comment; it only repeats the name below it. Say why, or say nothing.",
      },
      {
        applies: ({ lines, text }) =>
          lines.length > MAX_COMMENT_LINES && !LICENSE_PATTERN.test(text),
        message: `Cut this to ${MAX_COMMENT_LINES} lines or fewer: keep the constraint, drop the background.`,
      },
    ];

    // Consecutive own-line `//` comments at one indent read as one comment.
    const groups: CommentGroup[] = [];

    for (const comment of sourceCode.getAllComments()) {
      const previous = groups.at(-1);

      const isLineBelow = (above: ESTree.Comment) =>
        above.type === "Line" &&
        above.loc.end.line === comment.loc.start.line - 1 &&
        above.loc.start.column === comment.loc.start.column;

      const continues =
        previous !== undefined &&
        comment.type === "Line" &&
        isOwnLine(comment) &&
        isLineBelow(previous.last);

      if (continues) {
        previous.last = comment;
        previous.text = `${previous.text}\n${comment.value}`;
        previous.lines.push(...commentLines(comment));
      } else {
        groups.push({
          first: comment,
          last: comment,
          text: comment.value,
          lines: commentLines(comment),
          isLine: comment.type === "Line",
          isOwnLine: isOwnLine(comment),
        });
      }
    }

    return {
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      Program() {
        for (const group of groups) {
          const hasDirective = group.text
            .split("\n")
            .some((line) => DIRECTIVE_PATTERN.test(line));

          const failed = hasDirective
            ? undefined
            : checks.find((check) => check.applies(group));

          if (group.lines.length > 0 && failed !== undefined) {
            context.report({
              loc: { start: group.first.loc.start, end: group.last.loc.end },
              message: failed.message,
            });
          }
        }
      },
    };
  },
});
