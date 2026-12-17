"use client";

import { useCallback, useEffect, useState } from "react";
import { message } from "antd";
import { useHasRoles } from "@/components/auth/HasRoles";
import { clientFetch } from "@/lib/clientFetch";
import { Roles } from "@/shared/utils/enums/roles";
import {
  type AssignStaffToShiftInput,
  type CreateShiftTemplateInput,
  type GenerateShiftRosterInput,
  type GetAllStaffQuery,
  type GetWardsQuery,
  type ShiftManagementLookupsQuery,
  type ShiftManagementShiftsQuery,
} from "@/shared/graphql/generated/graphql";

const LOOKUP_PAGE_SIZE = 100;
const SHIFT_PAGE_SIZE = 10;

type ShiftTemplateRow =
  ShiftManagementLookupsQuery["shiftTemplates"]["items"][number];
type ShiftRow = ShiftManagementShiftsQuery["shifts"]["items"][number];
type StaffRow = GetAllStaffQuery["staffs"]["items"][number];
type WardRow = GetWardsQuery["wards"]["items"][number];
type ShiftTemplateFormValues = CreateShiftTemplateInput;
type ShiftRosterFormValues = Omit<
  GenerateShiftRosterInput,
  "startDate" | "endDate"
> & {
  startDate: import("dayjs").Dayjs;
  endDate: import("dayjs").Dayjs;
};
type AssignStaffFormValues = Omit<AssignStaffToShiftInput, "shiftId">;

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await clientFetch(url, init);
  const result = (await response.json()) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(result.error ?? "Shift operation failed");
  }
  return result;
}

function postJson<T>(url: string, data: unknown): Promise<T> {
  return requestJson<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

async function loadAllPages<T>(
  loadPage: (page: number) => Promise<{
    items: T[];
    pageCount: number;
  }>,
): Promise<T[]> {
  const firstPage = await loadPage(1);
  const items = [...firstPage.items];

  for (let page = 2; page <= firstPage.pageCount; page += 1) {
    const result = await loadPage(page);
    items.push(...result.items);
  }

  return items;
}

type TransitionAction = "publish" | "start" | "end" | "complete";

export default function useShiftManagement(timeZone: string) {
  const canReadStaff = useHasRoles([Roles.ADMIN, Roles.DOCTOR]);
  const [loadingLookups, setLoadingLookups] = useState(true);
  const [loadingShifts, setLoadingShifts] = useState(true);
  const [templates, setTemplates] = useState<ShiftTemplateRow[]>([]);
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [wards, setWards] = useState<WardRow[]>([]);
  const [shiftPage, setShiftPage] = useState(1);
  const [shiftTotal, setShiftTotal] = useState(0);
  const [shiftPageCount, setShiftPageCount] = useState(0);

  const loadLookups = useCallback(async () => {
    setLoadingLookups(true);
    try {
      const loadTemplates = (page: number) =>
        requestJson<{
          shiftTemplates: ShiftManagementLookupsQuery["shiftTemplates"];
        }>(`/api/shift/template/list?page=${page}&limit=${LOOKUP_PAGE_SIZE}`).then(
          (data) => data.shiftTemplates,
        );
      const loadWards = (page: number) =>
        requestJson<{ wards: GetWardsQuery["wards"] }>(
          `/api/ward/list?page=${page}&limit=${LOOKUP_PAGE_SIZE}&isActive=true`,
        ).then((data) => data.wards);
      const loadStaff = (page: number) =>
        requestJson<{ staffs: GetAllStaffQuery["staffs"] }>(
          `/api/staff/staff-list?page=${page}&limit=${LOOKUP_PAGE_SIZE}`,
        ).then((data) => data.staffs);

      const [allTemplates, allWards, allStaff] = await Promise.all([
        loadAllPages(loadTemplates),
        loadAllPages(loadWards),
        canReadStaff ? loadAllPages(loadStaff) : Promise.resolve([]),
      ]);
      setTemplates(allTemplates);
      setStaff(allStaff);
      setWards(allWards);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Failed to load shift options",
      );
    } finally {
      setLoadingLookups(false);
    }
  }, [canReadStaff]);

  const loadShifts = useCallback(async (page: number) => {
    setLoadingShifts(true);
    try {
      const data = await requestJson<{
        shifts: ShiftManagementShiftsQuery["shifts"];
      }>(`/api/shift/list?page=${page}&limit=${SHIFT_PAGE_SIZE}`);
      setShifts(data.shifts.items);
      setShiftTotal(data.shifts.total);
      setShiftPageCount(data.shifts.pageCount);
    } catch (error) {
      message.error(
        error instanceof Error ? error.message : "Failed to load shifts",
      );
    } finally {
      setLoadingShifts(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadLookups(), loadShifts(shiftPage)]);
  }, [loadLookups, loadShifts, shiftPage]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    void loadShifts(shiftPage);
  }, [loadShifts, shiftPage]);

  const createTemplate = useCallback(
    async (values: ShiftTemplateFormValues) => {
      try {
        await postJson("/api/shift/template/create", values);
        message.success("Shift template created");
        await loadLookups();
      } catch (error) {
        message.error(
          error instanceof Error
            ? error.message
            : "Failed to create shift template",
        );
        throw error;
      }
    },
    [loadLookups],
  );

  const generateRoster = useCallback(
    async (values: ShiftRosterFormValues) => {
      try {
        await postJson("/api/shift/generate-roster", {
          ...values,
          startDate: values.startDate.format("YYYY-MM-DD"),
          endDate: values.endDate.format("YYYY-MM-DD"),
        });
        message.success("Shift roster generated");
        setShiftPage(1);
        await loadShifts(1);
      } catch (error) {
        message.error(
          error instanceof Error ? error.message : "Failed to generate roster",
        );
        throw error;
      }
    },
    [loadShifts],
  );

  const transition = useCallback(
    async (action: TransitionAction, shift: ShiftRow) => {
      try {
        const route = {
          publish: "/api/shift/publish",
          start: "/api/shift/start",
          end: "/api/shift/end",
          complete: "/api/shift/complete",
        }[action];
        await postJson(route, { shiftId: shift.id });
        message.success(
          action === "end" ? "Shift marked as ending" : `Shift ${action}ed`,
        );
        await loadShifts(shiftPage);
      } catch (error) {
        message.error(
          error instanceof Error ? error.message : "Shift transition failed",
        );
        throw error;
      }
    },
    [loadShifts, shiftPage],
  );

  const cancelShift = useCallback(
    async (shift: ShiftRow, reason: string) => {
      try {
        await postJson("/api/shift/cancel", { shiftId: shift.id, reason });
        message.success("Shift cancelled");
        await loadShifts(shiftPage);
      } catch (error) {
        message.error(
          error instanceof Error ? error.message : "Shift cancellation failed",
        );
        throw error;
      }
    },
    [loadShifts, shiftPage],
  );

  const assignStaff = useCallback(
    async (shift: ShiftRow, values: AssignStaffFormValues) => {
      try {
        await postJson("/api/shift/assign-staff", {
          ...values,
          shiftId: shift.id,
        });
        message.success("Staff assigned");
        await loadShifts(shiftPage);
      } catch (error) {
        message.error(
          error instanceof Error ? error.message : "Failed to assign staff",
        );
        throw error;
      }
    },
    [loadShifts, shiftPage],
  );

  return {
    loading: loadingLookups || loadingShifts,
    loadingLookups,
    loadingShifts,
    templates,
    shifts,
    staff,
    wards,
    shiftPage,
    shiftPageCount,
    shiftTotal,
    shiftPageSize: SHIFT_PAGE_SIZE,
    timeZone,
    setShiftPage,
    refresh,
    createTemplate,
    generateRoster,
    transition,
    cancelShift,
    assignStaff,
  };
}
