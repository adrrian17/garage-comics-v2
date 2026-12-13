import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarDays,
  FileText,
  Landmark,
  LayoutDashboard,
  Library,
  Receipt,
  Send,
  ShieldCheck,
  TrendingUp,
  UserRound,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard-layout";
import type { DashboardSection } from "@/components/dashboard-layout";

const sections = [
  { to: "/admin", label: "Inicio", icon: LayoutDashboard },
  { to: "/admin/propuestas", label: "Propuestas", icon: FileText },
  { to: "/admin/comics", label: "Cómics", icon: BookOpen },
  { to: "/admin/ediciones", label: "Ediciones", icon: CalendarDays },
  { to: "/admin/compras", label: "Compras", icon: Receipt },
  { to: "/admin/envios", label: "Envíos de fondos", icon: Send },
  { to: "/admin/administradores", label: "Administradores", icon: ShieldCheck },
  { to: "/admin/perfil", label: "Mi perfil", icon: UserRound },
  { to: "/admin/mis-comics", label: "Mis cómics", icon: Library },
  { to: "/admin/mis-ventas", label: "Mis ventas", icon: TrendingUp },
  { to: "/admin/pagos", label: "Mis pagos", icon: Landmark },
] as const satisfies readonly [DashboardSection, ...DashboardSection[]];

const AdminLayout = () => (
  <DashboardLayout groupLabel="Administración" sections={sections} />
);

export const Route = createFileRoute("/admin")({
  beforeLoad: ({ context }) => {
    if (context.session === null) {
      // oxlint-disable-next-line typescript/only-throw-error -- TanStack Router redirects by throwing its redirect object.
      throw redirect({ to: "/entrar" });
    }

    if (context.session.user.role !== "admin") {
      // oxlint-disable-next-line typescript/only-throw-error -- TanStack Router redirects by throwing its redirect object.
      throw redirect({ to: "/autor" });
    }
  },
  head: () => ({
    meta: [
      { title: "Administración · Garage Cómics" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLayout,
});
