import { describe, expectTypeOf, it } from "vite-plus/test";

// A binding that references a type depending on `Cloudflare.Env` turns the others into `any` without an error.
describe("the Worker env", () => {
  it("keeps every binding typed", () => {
    expectTypeOf<Env["DB"]>().not.toBeAny();
    expectTypeOf<Env["COMICS"]>().not.toBeAny();
    expectTypeOf<Env["DOWNLOADS"]>().not.toBeAny();
    expectTypeOf<Env["EMAIL"]>().not.toBeAny();
    expectTypeOf<Env["WATERMARKER"]>().not.toBeAny();
    expectTypeOf<Env["BETTER_AUTH_SECRET"]>().not.toBeAny();
  });
});
