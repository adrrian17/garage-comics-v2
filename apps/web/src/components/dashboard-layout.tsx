import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@garage-comics/ui/components/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@garage-comics/ui/components/sidebar";
import {
  Link,
  Outlet,
  useLocation,
  useRouteContext,
} from "@tanstack/react-router";
import type { LinkProps } from "@tanstack/react-router";
import { ChevronsUpDown, LogOut, Store } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { SectionRule } from "@/components/page-intro";
import { useSignOut } from "@/lib/use-sign-out";

interface DashboardSection {
  to: Extract<LinkProps["to"], string>;
  label: string;
  icon: LucideIcon;
}

export interface DashboardGroup {
  label: string;
  sections: readonly [DashboardSection, ...DashboardSection[]];
}

interface DashboardProps {
  /** The first section of the first group is the dashboard's home and is current only on its exact path. */
  groups: readonly [DashboardGroup, ...DashboardGroup[]];
}

const homeOf = (groups: DashboardProps["groups"]) => groups[0].sections[0];

const isCurrent = (
  pathname: string,
  section: DashboardSection,
  home: DashboardSection
) =>
  section === home ? pathname === section.to : pathname.startsWith(section.to);

const DashboardNav = ({ groups }: DashboardProps) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { setOpenMobile } = useSidebar();
  const home = homeOf(groups);

  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.sections.map((section) => (
                <SidebarMenuItem key={section.to}>
                  <SidebarMenuButton
                    isActive={isCurrent(pathname, section, home)}
                    render={
                      <Link
                        to={section.to}
                        // Link sets aria-current itself; the home matches only its own path, not every page below it.
                        activeOptions={{ exact: section === home }}
                        onClick={() => {
                          setOpenMobile(false);
                        }}
                      />
                    }
                  >
                    <section.icon />
                    <span>{section.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
};

/** The signed-in account, with a menu to leave for the store or sign out. */
const DashboardFooter = () => {
  const user = useRouteContext({
    from: "__root__",
    select: (context) => context.session?.user,
  });

  const { signOut, isPending } = useSignOut();
  const initial = (user?.name.trim().at(0) ?? "").toUpperCase();

  return (
    <SidebarFooter>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
              <span
                aria-hidden
                className="bg-paper-deep text-print font-display grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold"
              >
                {initial}
              </span>
              <span className="grid min-w-0 flex-1 text-left leading-tight">
                <span className="text-foreground truncate font-semibold">
                  {user?.name}
                </span>
                <span className="text-muted-foreground truncate text-xs">
                  {user?.email}
                </span>
              </span>
              <ChevronsUpDown aria-hidden className="ml-auto" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top">
              <DropdownMenuItem render={<Link to="/" />}>
                <Store />
                Ver la tienda
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                // Stays open so the pending label shows until the page reloads.
                closeOnClick={false}
                disabled={isPending}
                onClick={() => {
                  void signOut();
                }}
              >
                <LogOut />
                {isPending ? "Cerrando sesión…" : "Cerrar sesión"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarFooter>
  );
};

/** The group and section of the current page, or undefined on a page outside the navigation. */
const useCurrentPlace = (groups: DashboardProps["groups"]) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const home = homeOf(groups);

  return groups
    .flatMap((group) => group.sections.map((section) => ({ group, section })))
    .find(({ section }) => isCurrent(pathname, section, home));
};

const DashboardBreadcrumb = ({ groups }: DashboardProps) => {
  const place = useCurrentPlace(groups);

  return (
    <p className="text-muted-foreground text-sm">
      {(place?.group ?? groups[0]).label}
    </p>
  );
};

const DashboardTitle = ({ groups }: DashboardProps) => {
  const current = useCurrentPlace(groups)?.section;

  // A not-found or error page inside a dashboard brings its own h1.
  if (current === undefined) {
    return null;
  }

  return (
    <header className="mb-10">
      <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">
        {current.label}
      </h1>
      <SectionRule />
    </header>
  );
};

/** The sidebar shell shared by the Admin and Author areas. */
export const DashboardLayout = ({ groups }: DashboardProps) => (
  <SidebarProvider>
    <Sidebar>
      <SidebarHeader>
        <Link
          to="/"
          className="focus-visible:ring-ring/50 m-2 w-fit shrink-0 rounded-sm outline-none focus-visible:ring-3"
        >
          <img
            src="/logo.webp"
            alt="Garage Cómics"
            width={130}
            height={56}
            className="h-10 w-auto"
          />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <DashboardNav groups={groups} />
      </SidebarContent>
      <DashboardFooter />
    </Sidebar>
    <SidebarInset className="min-w-0">
      <header className="bg-background/85 supports-backdrop-filter:bg-background/70 sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b px-4 backdrop-blur-md sm:px-6">
        <SidebarTrigger />
        <DashboardBreadcrumb groups={groups} />
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-10 pb-20 sm:px-6 sm:pt-12">
        <DashboardTitle groups={groups} />
        <div className="flex flex-col gap-8">
          <Outlet />
        </div>
      </div>
    </SidebarInset>
  </SidebarProvider>
);
