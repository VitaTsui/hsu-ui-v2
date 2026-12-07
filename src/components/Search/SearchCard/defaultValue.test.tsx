import { act, fireEvent, render, screen } from "@testing-library/react";
import React, { useState } from "react";
import { describe, expect, it } from "vitest";

import SearchCard from ".";

/**
 * 2.8.18：父组件每次渲染都传一个新的 defaultValue 对象（内容相同），SearchCard 曾按引用把它当成「新默认值」重新套用，
 * 用户刚点的选项在父组件随之重渲染时被清回默认值：选中项不高亮、多选只剩最后一次点击。
 */

const OPTIONS = [
  {
    label: "地区",
    name: "province",
    multiple: true,
    items: [
      { label: "浙江", value: "浙江" },
      { label: "江苏", value: "江苏" },
    ],
  },
];

function Parent({ onValues }: { onValues: (v: Record<string, unknown>) => void }) {
  const [, setValues] = useState<Record<string, unknown>>({});
  // A new, equal object on every render — as a parent that derives the default value inline does. onChange is
  // reported while SearchCard renders, so the parent defers its own update (as consumers do).
  return (
    <SearchCard
      options={OPTIONS}
      defaultValue={{}}
      onChange={(v) => {
        onValues(v);
        void Promise.resolve().then(() => setValues(v));
      }}
    />
  );
}

const isActive = (label: string) => screen.getAllByText(label).some((el) => el.className.includes("active"));

describe("SearchCard：defaultValue 只在内容变化时重新套用", () => {
  it("父组件重渲染不清掉已选项，多选能累积", async () => {
    let last: Record<string, unknown> = {};
    render(<Parent onValues={(v) => (last = v)} />);
    await act(async () => {
      fireEvent.click(screen.getByText("浙江"));
    });
    expect(isActive("浙江")).toBe(true);
    await act(async () => {
      fireEvent.click(screen.getByText("江苏"));
    });
    expect(isActive("浙江")).toBe(true);
    expect(isActive("江苏")).toBe(true);
    expect(last.province).toEqual(expect.arrayContaining(["浙江", "江苏"]));
  });

  it("defaultValue 内容真的变了仍会套用", async () => {
    const { rerender } = render(<SearchCard options={OPTIONS} defaultValue={{ province: ["浙江"] }} />);
    expect(isActive("浙江")).toBe(true);
    await act(async () => {
      rerender(<SearchCard options={OPTIONS} defaultValue={{ province: ["江苏"] }} />);
    });
    expect(isActive("江苏")).toBe(true);
    expect(isActive("浙江")).toBe(false);
  });
});
