import { Button } from "@garage-comics/ui/components/button";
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
import { LogOut } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { SectionRule } from "@/components/page-intro";
import { useSignOut } from "@/lib/use-sign-out";

export interface DashboardSection {
  to: Extract<LinkProps["to"], string>;
  label: string;
  icon: LucideIcon;
}

interface DashboardProps {
  /** Heading of the navigation group. */
  groupLabel: string;
  /** The first section is the dashboard's home and is current only on its exact path. */
  sections: readonly [DashboardSection, ...DashboardSection[]];
}

const isCurrent = (
  pathname: string,
  section: DashboardSection,
  home: DashboardSection
) =>
  section === home ? pathname === section.to : pathname.startsWith(section.to);

const DashboardNav = ({ groupLabel, sections }: DashboardProps) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { setOpenMobile } = useSidebar();
  const [home] = sections;

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {sections.map((section) => (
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
  );
};

const DashboardFooter = () => {
  const user = useRouteContext({
    from: "__root__",
    select: (context) => context.session?.user,
  });

  const signOut = useSignOut();

  return (
    <SidebarFooter>
      <div className="panel flex flex-col gap-3 p-4">
        <div className="flex min-w-0 flex-col">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <p className="text-muted-foreground truncate text-xs">
            {user?.email}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => {
            void signOut();
          }}
        >
          <LogOut data-icon="inline-start" />
          Cerrar sesión
        </Button>
      </div>
    </SidebarFooter>
  );
};

const DashboardTitle = ({ sections }: Pick<DashboardProps, "sections">) => {
  const pathname = useLocation({ select: (location) => location.pathname });
  const [home] = sections;

  const current = sections.find((section) =>
    isCurrent(pathname, section, home)
  );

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
export const DashboardLayout = ({ groupLabel, sections }: DashboardProps) => (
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
        <DashboardNav groupLabel={groupLabel} sections={sections} />
      </SidebarContent>
      <DashboardFooter />
    </Sidebar>
    <SidebarInset className="min-w-0">
      <header className="bg-background/85 supports-backdrop-filter:bg-background/70 sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b px-4 backdrop-blur-md sm:px-6">
        <SidebarTrigger />
        <p className="text-muted-foreground text-sm">{groupLabel}</p>
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pt-10 pb-20 sm:px-6 sm:pt-12">
        <DashboardTitle sections={sections} />
        <div className="flex flex-col gap-8">
          <Outlet />
        </div>
      </div>
    </SidebarInset>
  </SidebarProvider>
);
