import * as React from "react"
import {
  IconCamera,
  IconChartBar,
  IconDashboard,
  IconHelp,
  IconHistory,
  IconInnerShadowTop,
  IconSearch,
  IconSettings,
  IconSparkles,
  IconSticker,
  IconWallet,
} from "@tabler/icons-react"

import { NavDocuments } from "@/components/nav-documents"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const data = {
  user: {
    name: "Foodie",
    email: "snappy@local.app",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "Hari Ini",
      url: "#",
      icon: IconDashboard,
    },
    {
      title: "Riwayat",
      url: "#",
      icon: IconHistory,
    },
    {
      title: "Koleksi Stiker",
      url: "#",
      icon: IconSticker,
    },
    {
      title: "Statistik",
      url: "#",
      icon: IconChartBar,
    },
  ],
  navSecondary: [
    {
      title: "Pengaturan",
      url: "#",
      icon: IconSettings,
    },
    {
      title: "Bantuan",
      url: "#",
      icon: IconHelp,
    },
    {
      title: "Cari Makanan",
      url: "#",
      icon: IconSearch,
    },
  ],
  documents: [
    {
      name: "Galeri Foto Asli",
      url: "#",
      icon: IconCamera,
    },
    {
      name: "Budget Makan",
      url: "#",
      icon: IconWallet,
    },
    {
      name: "Favoritku",
      url: "#",
      icon: IconSparkles,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <a href="#">
                <IconInnerShadowTop className="size-5! text-amber-600 dark:text-amber-400" />
                <span className="text-base font-bold tracking-tight">
                  Snappy Food
                </span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
