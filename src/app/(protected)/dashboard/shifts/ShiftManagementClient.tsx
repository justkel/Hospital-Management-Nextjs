"use client";

import { CalendarDays, Clock3, Users } from "lucide-react";
import { Tabs } from "antd";
import type { ShiftManagementShiftsQuery } from "@/shared/graphql/generated/graphql";
import ShiftRosterSection from "./components/ShiftRosterSection";
import ShiftTemplatesSection from "./components/ShiftTemplatesSection";
import useShiftManagement from "./useShiftManagement";

type TransitionAction = "publish" | "start" | "end" | "complete";
type ShiftRow = ShiftManagementShiftsQuery["shifts"]["items"][number];

export default function ShiftManagementClient({
  timeZone,
}: {
  timeZone: string;
}) {
  const management = useShiftManagement(timeZone);

  const transition = (action: TransitionAction, shift: ShiftRow) =>
    management.transition(action, shift);

  return (
    <div className="min-h-screen !bg-[#FAFAF8]">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <header className="overflow-hidden rounded-2xl border !border-[#E8E6E0] !bg-white">
          <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full !bg-[#1D9E75]" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] !text-[#1D9E75]">
                  Workforce Operations
                </p>
              </div>
              <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight !text-[#16211B] sm:text-[34px]">
                Shift Management
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed !text-[#767570] sm:text-[15px]">
                Configure shift templates, build rosters, assign staff, and
                manage shift lifecycle. Roster dates and times use {timeZone}.
              </p>
            </div>

            <div className="flex gap-6 border-t !border-[#E8E6E0] pt-5 sm:gap-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] !text-[#B4B2A9]">
                  <CalendarDays size={12} />
                  Shifts
                </p>
                <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums !text-[#16211B]">
                  {management.shiftTotal}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] !text-[#B4B2A9]">
                  <Clock3 size={12} />
                  Templates
                </p>
                <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums !text-[#16211B]">
                  {management.templates.length}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.12em] !text-[#B4B2A9]">
                  <Users size={12} />
                  Active staff
                </p>
                <p className="mt-1.5 font-mono text-[26px] font-semibold tabular-nums !text-[#16211B]">
                  {
                    management.staff.filter(
                      (member) => member.status === "ACTIVE",
                    ).length
                  }
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="mt-6 sm:mt-8">
          <Tabs
            items={[
              {
                key: "templates",
                label: "Shift templates",
                children: (
                  <ShiftTemplatesSection
                    templates={management.templates}
                    loading={management.loadingLookups}
                    onCreate={management.createTemplate}
                  />
                ),
              },
              {
                key: "roster",
                label: "Roster & shifts",
                children: (
                  <ShiftRosterSection
                    templates={management.templates}
                    shifts={management.shifts}
                    staff={management.staff}
                    wards={management.wards}
                    loading={management.loadingShifts}
                    loadingLookups={management.loadingLookups}
                    page={management.shiftPage}
                    pageSize={management.shiftPageSize}
                    total={management.shiftTotal}
                    timeZone={timeZone}
                    onPageChange={management.setShiftPage}
                    onGenerate={management.generateRoster}
                    onTransition={transition}
                    onCancel={management.cancelShift}
                    onAssign={management.assignStaff}
                  />
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
