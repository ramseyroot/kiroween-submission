import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDate, formatMoney, formatMonth, formatNumber, label } from "./format.ts";

test("formatMoney divides minor units and groups thousands", () => {
  const rows: [number, string, string][] = [
    [0, "GHS", "GHS 0"],
    [9_900, "GHS", "GHS 99"],
    [120_000, "GHS", "GHS 1,200"],
    [1_250, "GHS", "GHS 12.50"],
    [1, "GHS", "GHS 0.01"],
    [123_456_700, "GHS", "GHS 1,234,567"],
  ];
  for (const [minor, currency, expected] of rows) assert.equal(formatMoney(minor, currency), expected, `${minor}`);
});

test("formatNumber groups thousands", () => {
  const rows: [number, string][] = [[0, "0"], [999, "999"], [7000, "7,000"], [1_000_000, "1,000,000"], [12.5, "12.5"]];
  for (const [n, expected] of rows) assert.equal(formatNumber(n), expected);
});

test("formatDate gives day, short month and year in UTC", () => {
  const rows: [string, string][] = [
    ["2026-11-12T08:00:00.000Z", "12 Nov 2026"],
    ["2026-12-31T23:59:59.000Z", "31 Dec 2026"],
    ["2027-03-04", "4 Mar 2027"],
    ["not a date", "not a date"],
    ["", ""],
  ];
  for (const [iso, expected] of rows) assert.equal(formatDate(iso), expected, iso);
});

test("formatMonth names the month", () => {
  const rows: [string, string][] = [["2026-12", "December 2026"], ["2027-01", "January 2027"], ["2026-13", "2026-13"], ["December", "December"]];
  for (const [m, expected] of rows) assert.equal(formatMonth(m), expected);
});

test("label capitalises the first letter only", () => {
  const rows: [string, string][] = [["food", "Food"], ["motorbike", "Motorbike"], ["Greater Accra", "Greater Accra"], ["", ""]];
  for (const [v, expected] of rows) assert.equal(label(v), expected);
});
