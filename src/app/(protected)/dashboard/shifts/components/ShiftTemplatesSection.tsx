"use client";

import { useState } from "react";
import { Button, Checkbox, Form, Input } from "antd";
import { HasRoles } from "@/components/auth/HasRoles";
import type { CreateShiftTemplateInput, ShiftManagementLookupsQuery } from "@/shared/graphql/generated/graphql";
import { Roles } from "@/shared/utils/enums/roles";
import { Clock3, MoonStar, Plus, Sun } from "lucide-react";

type ShiftTemplateRow =
  ShiftManagementLookupsQuery["shiftTemplates"]["items"][number];

export default function ShiftTemplatesSection({
  templates,
  loading,
  onCreate,
}: {
  templates: ShiftTemplateRow[];
  loading: boolean;
  onCreate: (values: CreateShiftTemplateInput) => Promise<void>;
}) {
  const [form] = Form.useForm<CreateShiftTemplateInput>();
  const [saving, setSaving] = useState(false);

  const createTemplate = async (values: CreateShiftTemplateInput) => {
    setSaving(true);
    try {
      await onCreate(values);
      form.resetFields();
    } catch {
      return;
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.4fr)]">
      <HasRoles roles={[Roles.ADMIN]}>
        <section className="overflow-hidden rounded-2xl border border-[#E8E6E0] bg-white shadow-sm">
          <div className="border-b border-[#F0EFE9] px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0FAF5] text-[#1D9E75]">
                <Plus size={19} />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#16211B]">Create a template</h2>
                <p className="mt-0.5 text-xs text-[#767570]">Define reusable shift hours.</p>
              </div>
            </div>
          </div>
          <div className="px-5 py-5 sm:px-6">
          <Form
            form={form}
            layout="vertical"
            onFinish={createTemplate}
            initialValues={{ crossMidnight: false, isActive: true }}
          >
            <Form.Item
              name="name"
              label="Template name"
              rules={[{ required: true }]}
            >
              <Input placeholder="Morning Shift" maxLength={100} />
            </Form.Item>
            <Form.Item name="code" label="Code" rules={[{ required: true }]}>
              <Input placeholder="MORN" maxLength={32} />
            </Form.Item>
            <Form.Item name="description" label="Description">
              <Input.TextArea rows={3} maxLength={1000} />
            </Form.Item>
            <div className="grid grid-cols-2 gap-3">
              <Form.Item
                name="startTime"
                label="Start time"
                rules={[
                  { required: true },
                  {
                    pattern: /^([01]\d|2[0-3]):[0-5]\d$/,
                    message: "Use HH:mm",
                  },
                ]}
              >
                <Input placeholder="07:00" />
              </Form.Item>
              <Form.Item
                name="endTime"
                label="End time"
                rules={[
                  { required: true },
                  {
                    pattern: /^([01]\d|2[0-3]):[0-5]\d$/,
                    message: "Use HH:mm",
                  },
                ]}
              >
                <Input placeholder="15:00" />
              </Form.Item>
            </div>
            <Form.Item name="crossMidnight" valuePropName="checked">
              <Checkbox>Ends the following day</Checkbox>
            </Form.Item>
            <Form.Item name="isActive" valuePropName="checked" className="!mb-5">
              <Checkbox>Available for roster generation</Checkbox>
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={saving} className="!h-10 !rounded-lg">
              Save shift template
            </Button>
          </Form>
          </div>
        </section>
      </HasRoles>

      <section className="overflow-hidden rounded-2xl border border-[#E8E6E0] bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-[#F0EFE9] px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-[#16211B]">Shift templates</h2>
            <p className="mt-1 text-xs text-[#767570]">Reusable schedules for roster generation.</p>
          </div>
          <span className="rounded-full bg-[#F7F7F5] px-3 py-1 text-xs font-semibold text-[#5F5E5A]">
            {templates.length} {templates.length === 1 ? "template" : "templates"}
          </span>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
          {loading ? (
            [0, 1, 2, 3].map((item) => (
              <div key={item} className="h-36 animate-pulse rounded-xl bg-[#F7F7F5]" />
            ))
          ) : templates.length === 0 ? (
            <div className="col-span-full rounded-xl border border-dashed border-[#D8D6CE] px-5 py-14 text-center">
              <Clock3 size={24} className="mx-auto text-[#B4B2A9]" />
              <h3 className="mt-3 text-sm font-semibold text-[#16211B]">No templates yet</h3>
              <p className="mt-1 text-xs text-[#767570]">Create a template to start building rosters.</p>
            </div>
          ) : (
            templates.map((template) => (
              <article key={template.id} className="rounded-xl border border-[#E8E6E0] p-4 transition hover:border-[#C8DCCF] hover:shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${template.crossMidnight ? "bg-indigo-50 text-indigo-600" : "bg-amber-50 text-amber-600"}`}>
                      {template.crossMidnight ? <MoonStar size={18} /> : <Sun size={18} />}
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-[#16211B]">{template.name}</h3>
                      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#96948D]">{template.code}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${template.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                    {template.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#F7F7F5] px-3 py-2.5">
                  <Clock3 size={14} className="text-[#1D9E75]" />
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#2C2C2A]">
                    {template.startTime} <span className="px-1 text-[#B4B2A9]">—</span> {template.endTime}
                  </span>
                  {template.crossMidnight && <span className="ml-auto text-[10px] text-[#767570]">+1 day</span>}
                </div>
                {template.description && (
                  <p className="mt-3 line-clamp-2 text-xs leading-5 text-[#767570]">{template.description}</p>
                )}
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
