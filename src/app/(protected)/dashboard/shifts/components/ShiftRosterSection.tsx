"use client";

import { useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  DatePicker,
  Form,
  Input,
  Modal,
  Pagination,
  Select,
} from "antd";
import dayjs from "dayjs";
import { CalendarDays, Clock3, MapPin, Users } from "lucide-react";
import type {
  AssignStaffToShiftInput,
  GenerateShiftRosterInput,
  GetAllStaffQuery,
  GetWardsQuery,
  ShiftManagementLookupsQuery,
  ShiftManagementShiftsQuery,
} from "@/shared/graphql/generated/graphql";
import { ShiftStatus, StaffStatus } from "@/shared/graphql/generated/graphql";
import { HasRoles, useHasRoles } from "@/components/auth/HasRoles";
import { Roles } from "@/shared/utils/enums/roles";

type ShiftTemplateRow =
  ShiftManagementLookupsQuery["shiftTemplates"]["items"][number];
type ShiftRow = ShiftManagementShiftsQuery["shifts"]["items"][number];
type StaffRow = GetAllStaffQuery["staffs"]["items"][number];
type WardRow = GetWardsQuery["wards"]["items"][number];
type ShiftRosterFormValues = Omit<
  GenerateShiftRosterInput,
  "startDate" | "endDate"
> & {
  startDate: dayjs.Dayjs;
  endDate: dayjs.Dayjs;
};
type AssignStaffFormValues = Omit<AssignStaffToShiftInput, "shiftId">;

type TransitionAction = "publish" | "start" | "end" | "complete";

function formatShiftDate(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatShiftTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

const statusStyle: Record<ShiftStatus, string> = {
  [ShiftStatus.Draft]: "border-slate-200 bg-slate-50 text-slate-600",
  [ShiftStatus.Published]: "border-blue-200 bg-blue-50 text-blue-700",
  [ShiftStatus.Active]: "border-emerald-200 bg-emerald-50 text-emerald-700",
  [ShiftStatus.Ending]: "border-amber-200 bg-amber-50 text-amber-700",
  [ShiftStatus.Completed]: "border-cyan-200 bg-cyan-50 text-cyan-700",
  [ShiftStatus.Cancelled]: "border-red-200 bg-red-50 text-red-700",
};

export default function ShiftRosterSection({
  templates,
  shifts,
  staff,
  wards,
  loading,
  loadingLookups,
  page,
  pageSize,
  total,
  timeZone,
  onPageChange,
  onGenerate,
  onTransition,
  onCancel,
  onAssign,
}: {
  templates: ShiftTemplateRow[];
  shifts: ShiftRow[];
  staff: StaffRow[];
  wards: WardRow[];
  loading: boolean;
  loadingLookups: boolean;
  page: number;
  pageSize: number;
  total: number;
  timeZone: string;
  onPageChange: (page: number) => void;
  onGenerate: (values: ShiftRosterFormValues) => Promise<void>;
  onTransition: (action: TransitionAction, shift: ShiftRow) => Promise<void>;
  onCancel: (shift: ShiftRow, reason: string) => Promise<void>;
  onAssign: (shift: ShiftRow, values: AssignStaffFormValues) => Promise<void>;
}) {
  const canAdministerShifts = useHasRoles([Roles.ADMIN]);
  const [rosterForm] = Form.useForm<ShiftRosterFormValues>();
  const [assignmentForm] = Form.useForm<AssignStaffFormValues>();
  const [cancellationForm] = Form.useForm<{ reason: string }>();
  const [assignShift, setAssignShift] = useState<ShiftRow | null>(null);
  const [cancelShift, setCancelShift] = useState<ShiftRow | null>(null);
  const [saving, setSaving] = useState(false);

  const generateRoster = async (values: ShiftRosterFormValues) => {
    setSaving(true);
    try {
      await onGenerate(values);
      rosterForm.resetFields();
    } catch {
      return;
    } finally {
      setSaving(false);
    }
  };

  const assignStaff = async (values: AssignStaffFormValues) => {
    if (!assignShift) return;
    setSaving(true);
    try {
      await onAssign(assignShift, values);
      setAssignShift(null);
      assignmentForm.resetFields();
    } catch {
      return;
    } finally {
      setSaving(false);
    }
  };

  const cancelShiftWithReason = async ({ reason }: { reason: string }) => {
    if (!cancelShift) return;
    setSaving(true);
    try {
      await onCancel(cancelShift, reason.trim());
      setCancelShift(null);
      cancellationForm.resetFields();
    } catch {
      return;
    } finally {
      setSaving(false);
    }
  };

  const activeStaff = staff.filter(
    (member) => member.status === StaffStatus.Active,
  );
  const activeWards = wards.filter((ward) => ward.isActive);
  const shiftsOnPage = shifts.map((shift) => {
    const assignedStaff = shift.assignments.filter(
      (assignment) => assignment.status !== "CANCELLED",
    );
    return { shift, assignedStaff };
  });

  return (
    <div className="space-y-6">
      <HasRoles roles={[Roles.ADMIN]}>
        <section className="overflow-hidden rounded-2xl border border-[#E8E6E0] bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-[#F0EFE9] px-5 py-5 sm:px-7">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0FAF5] text-[#1D9E75]">
                <CalendarDays size={18} />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#16211B]">
                  Build a roster
                </h2>
                <p className="text-xs text-[#767570]">
                  Create shifts for a date range and assign the team.
                </p>
              </div>
            </div>
          </div>
          <div className="px-5 py-5 sm:px-7 sm:py-6">
            <p className="mb-5 inline-flex items-center gap-2 rounded-lg bg-[#F7F7F5] px-3 py-2 text-xs text-[#767570]">
              <Clock3 size={14} className="text-[#1D9E75]" />
              All schedule times use <strong className="font-semibold text-[#5F5E5A]">{timeZone}</strong>
            </p>
          <Form form={rosterForm} layout="vertical" onFinish={generateRoster}>
            <div className="grid gap-x-4 gap-y-1 md:grid-cols-2 xl:grid-cols-4">
              <Form.Item
                name="shiftTemplateId"
                label="Template"
                rules={[{ required: true }]}
              >
                <Select
                  loading={loadingLookups}
                  options={templates
                    .filter((template) => template.isActive)
                    .map((template) => ({
                      value: template.id,
                      label: `${template.name} (${template.startTime}–${template.endTime})`,
                    }))}
                  placeholder="Select template"
                />
              </Form.Item>
              <Form.Item name="wardId" label="Ward">
                <Select
                  allowClear
                  loading={loadingLookups}
                  options={activeWards.map((ward) => ({
                    value: ward.id,
                    label: ward.name,
                  }))}
                  placeholder="Hospital-wide or ward"
                />
              </Form.Item>
              <Form.Item
                name="startDate"
                label="Start date"
                rules={[{ required: true }]}
              >
                <DatePicker className="w-full" />
              </Form.Item>
              <Form.Item
                name="endDate"
                label="End date"
                dependencies={["startDate"]}
                rules={[
                  { required: true },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (
                        !value ||
                        !getFieldValue("startDate") ||
                        !dayjs(value).isBefore(
                          dayjs(getFieldValue("startDate")),
                          "day",
                        )
                      ) {
                        return Promise.resolve();
                      }
                      return Promise.reject(
                        new Error(
                          "End date must be on or after the start date",
                        ),
                      );
                    },
                  }),
                ]}
              >
                <DatePicker className="w-full" />
              </Form.Item>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Form.Item
                name="staffIds"
                label="Assigned staff"
                rules={[{ required: true, type: "array", min: 1 }]}
              >
                <Checkbox.Group
                  className="grid grid-cols-1 sm:grid-cols-2"
                  options={activeStaff.map((member) => ({
                    label: `${member.fullName} — ${member.roles.join(", ")}`,
                    value: member.id,
                  }))}
                />
              </Form.Item>
              <Form.Item name="leadStaffId" label="Shift lead">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  loading={loadingLookups}
                  options={activeStaff.map((member) => ({
                    value: member.id,
                    label: member.fullName,
                  }))}
                  placeholder="Select shift lead"
                />
              </Form.Item>
            </div>
            <div className="mt-2 flex flex-col gap-4 border-t border-[#F0EFE9] pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Form.Item name="publish" valuePropName="checked" className="!mb-0">
                <Checkbox>Publish roster immediately</Checkbox>
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={saving} className="!h-10 !rounded-lg !px-5">
                Generate shifts
              </Button>
            </div>
          </Form>
          </div>
        </section>
      </HasRoles>

      <section className="overflow-hidden rounded-2xl border border-[#E8E6E0] bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[#F0EFE9] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <div>
            <h2 className="text-base font-semibold text-[#16211B]">Roster</h2>
            <p className="mt-1 text-xs text-[#767570]">
              {total} {total === 1 ? "shift" : "shifts"} in this roster
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[#F0FAF5] px-3 py-1.5 text-xs font-medium text-[#1D9E75]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1D9E75]" />
            {timeZone}
          </span>
        </div>

        <div className="space-y-3 p-4 sm:p-6">
          {loading ? (
            <div className="space-y-3" aria-label="Loading shifts">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-36 animate-pulse rounded-xl bg-[#F7F7F5]" />
              ))}
            </div>
          ) : shiftsOnPage.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D8D6CE] px-5 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FAF5] text-[#1D9E75]">
                <CalendarDays size={22} />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-[#16211B]">No shifts to show</h3>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#767570]">
                Generate a roster to see scheduled shifts here.
              </p>
            </div>
          ) : (
            shiftsOnPage.map(({ shift: row, assignedStaff }) => (
              <article
                key={row.id}
                className="rounded-xl border border-[#E8E6E0] bg-white p-4 transition hover:border-[#C8DCCF] hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#16211B]">
                        {row.name || row.shiftTemplate?.name || "Shift"}
                      </h3>
                      <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${statusStyle[row.status]}`}>
                        {row.status.toLowerCase().replace("_", " ")}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#767570]">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={14} className="text-[#1D9E75]" />
                        {formatShiftDate(row.startAt, timeZone)}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <Clock3 size={14} className="text-[#1D9E75]" />
                        {formatShiftTime(row.startAt, timeZone)}
                        <span className="text-[#B4B2A9]">to</span>
                        {formatShiftTime(row.endAt, timeZone)}
                        {formatShiftDate(row.startAt, timeZone) !==
                          formatShiftDate(row.endAt, timeZone) && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-600">
                            next day
                          </span>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <MapPin size={14} className="text-[#1D9E75]" />
                        {row.ward?.name || "Hospital-wide"}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-3 border-t border-[#F0EFE9] pt-3 sm:grid-cols-2">
                      <div className="flex min-w-0 items-start gap-2">
                        <Users size={14} className="mt-0.5 shrink-0 text-[#B4B2A9]" />
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#B4B2A9]">Assigned team</p>
                          <p className="mt-1 truncate text-xs text-[#5F5E5A]">
                            {assignedStaff.map((assignment) => assignment.staff?.fullName).filter(Boolean).join(", ") || "No staff assigned"}
                          </p>
                        </div>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#B4B2A9]">Shift lead</p>
                        <p className="mt-1 truncate text-xs text-[#5F5E5A]">{row.leadStaff?.fullName || "Not assigned"}</p>
                      </div>
                    </div>

                    {row.status === ShiftStatus.Cancelled && (
                      <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                        <strong>Cancellation reason:</strong> {row.cancellationReason || "Not recorded"}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-[#F0EFE9] pt-3 xl:w-44 xl:shrink-0 xl:justify-end xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
                    {canAdministerShifts && row.status === ShiftStatus.Draft && (
                      <Button size="small" onClick={() => void onTransition("publish", row)}>Publish</Button>
                    )}
                    {row.status === ShiftStatus.Published && (
                      <Button size="small" type="primary" onClick={() => void onTransition("start", row)}>Start shift</Button>
                    )}
                    {row.status === ShiftStatus.Active && (
                      <Button size="small" onClick={() => void onTransition("end", row)}>End shift</Button>
                    )}
                    {row.status === ShiftStatus.Ending && (
                      <Button size="small" type="primary" onClick={() => void onTransition("complete", row)}>Complete</Button>
                    )}
                    {canAdministerShifts && [ShiftStatus.Draft, ShiftStatus.Published].includes(row.status) && (
                      <Button size="small" onClick={() => setAssignShift(row)}>Assign team</Button>
                    )}
                    {canAdministerShifts && ![ShiftStatus.Cancelled, ShiftStatus.Completed].includes(row.status) && (
                      <Button size="small" danger onClick={() => setCancelShift(row)}>Cancel</Button>
                    )}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {total > pageSize && (
          <div className="flex justify-end border-t border-[#F0EFE9] px-5 py-4">
            <Pagination
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger={false}
              showTotal={(count) => `${count} shifts`}
              onChange={onPageChange}
              size="small"
            />
          </div>
        )}
      </section>

      <Modal
        open={!!assignShift}
        title={`Assign staff — ${assignShift?.name || assignShift?.shiftTemplate?.name || "Shift"}`}
        onCancel={() => {
          setAssignShift(null);
          assignmentForm.resetFields();
        }}
        onOk={() => assignmentForm.submit()}
        confirmLoading={saving}
        destroyOnHidden
      >
        <Form form={assignmentForm} layout="vertical" onFinish={assignStaff}>
          <Form.Item
            name="staffIds"
            label="Staff"
            rules={[{ required: true, type: "array", min: 1 }]}
          >
            <Checkbox.Group
              className="grid grid-cols-1"
              options={activeStaff.map((member) => ({
                label: `${member.fullName} — ${member.roles.join(", ")}`,
                value: member.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="roleInShift" label="Role in shift">
            <Input placeholder="Nurse, Doctor, Shift Lead" maxLength={100} />
          </Form.Item>
          <Form.Item name="notes" label="Assignment notes">
            <Input.TextArea rows={3} maxLength={1000} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        open={!!cancelShift}
        title="Cancel shift"
        okText="Cancel shift"
        okButtonProps={{ danger: true }}
        onCancel={() => {
          setCancelShift(null);
          cancellationForm.resetFields();
        }}
        onOk={() => cancellationForm.submit()}
        confirmLoading={saving}
        destroyOnHidden
        styles={{
          header: { background: "#fff" },
          body: { background: "#fff" },
          footer: { background: "#fff" },
        }}
      >
        <Alert
          type="warning"
          showIcon
          message="Cancellation reason is required and will appear in the shift record and audit log."
          className="mb-4"
        />
        <Form
          form={cancellationForm}
          layout="vertical"
          onFinish={cancelShiftWithReason}
        >
          <Form.Item
            name="reason"
            label="Reason"
            rules={[
              { required: true, whitespace: true, message: "Enter a reason" },
              { max: 1000, message: "Reason must be 1000 characters or fewer" },
            ]}
          >
            <Input.TextArea rows={4} maxLength={1000} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
