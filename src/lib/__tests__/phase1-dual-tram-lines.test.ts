import { describe, expect, it } from "vitest";
import { getWorkspaceInitialLocations } from "@/lib/workspaces";
import {
  findTramLinesForDestination,
  getMultiLineTramStates,
  getNextTramDeparture,
} from "@/lib/tram";
import { retrieveContext } from "@/lib/rag";

describe("Phase 1: MJU Dual Electric Shuttle (Red Line 8 stops + Blue Line 13 stops + Official Timetable)", () => {
  it("loads both Red Line (8 stops) and Blue Line (13 stops) from mju_campus locations", () => {
    const data = getWorkspaceInitialLocations("mju_campus");
    expect(data.tramLines).toBeDefined();
    expect(data.tramLines?.length).toBe(2);

    const red = data.tramLines?.find((l) => l.id === "red");
    const blue = data.tramLines?.find((l) => l.id === "blue");

    expect(red).toBeDefined();
    expect(blue).toBeDefined();
    expect(red?.color).toBe("#DC2626");
    expect(blue?.color).toBe("#2563EB");

    // Verify exact 8 Red Line stops from official sign
    expect(red?.stops.map((s) => s.stopName)).toEqual([
      "อาคารวุฒากาศ",
      "อาคารคุณพระช่วงฯ",
      "อาคารเรียนรวม 70 ปี",
      "สาขาพืชผัก",
      "คณะบริหารธุรกิจ / คณะบริหารศาสตร์",
      "อาคารเรียนรวม 80 ปี",
      "อาคารชูติวัตร",
      "วิทยาลัยนานาชาติ",
    ]);

    // Verify exact 13 Blue Line stops from official route map
    expect(blue?.stops.map((s) => s.stopName)).toEqual([
      "อาคารวุฒากาศ",
      "อาคารอำนวย ยศสุข",
      "อาคารศูนย์ ทศมินทรบพิตร",
      "คณะวิทยาศาสตร์ / คณะสารสนเทศและการสื่อสาร",
      "อาคารดินและปุ๋ย",
      "คณะวิศวกรรมฯ / คณะพยาบาล",
      "อาคารเพิ่มพูน",
      "อาคารพนม สมิตานนท์",
      "คณะเทคโนโลยีการประมง",
      "โรงอาหาร กรีนแคนทีน",
      "อาคารจุฬาภรณ์ คณะวิทยาศาสตร์",
      "อาคารชูติวัตร",
      "อาคารวุฒากาศ เอ",
    ]);

    // Verify interchange stops (อาคารวุฒากาศ & อาคารชูติวัตร)
    const redWutthakat = red?.stops.find((s) => s.stopName === "อาคารวุฒากาศ");
    const redChutiwat = red?.stops.find((s) => s.stopName === "อาคารชูติวัตร");
    const blueWutthakat = blue?.stops.find((s) => s.stopName === "อาคารวุฒากาศ");
    const blueChutiwat = blue?.stops.find((s) => s.stopName === "อาคารชูติวัตร");

    expect(redWutthakat?.interchangeWith).toContain("blue");
    expect(redChutiwat?.interchangeWith).toContain("blue");
    expect(blueWutthakat?.interchangeWith).toContain("red");
    expect(blueChutiwat?.interchangeWith).toContain("red");
  });

  it("calculates exact next departure times matching the official onboard timetable (UTC+7)", () => {
    const data = getWorkspaceInitialLocations("mju_campus");
    const red = data.tramLines!.find((l) => l.id === "red")!;
    const blue = data.tramLines!.find((l) => l.id === "blue")!;

    // 08:12 BKK (rush hour 07:30-09:00 every 5 min) -> 08:15
    const rushMorning = new Date("2026-12-28T08:12:00+07:00");
    const redMorning = getNextTramDeparture(red, rushMorning, "th");
    const blueMorning = getNextTramDeparture(blue, rushMorning, "th");
    expect(redMorning.inService).toBe(true);
    expect(redMorning.isRushHour).toBe(true);
    expect(redMorning.nextDeparture).toBe("08:15");
    expect(redMorning.minutesUntilDeparture).toBe(3);
    expect(blueMorning.nextDeparture).toBe("08:15");

    // 11:37 BKK (lunch rush 11:00-13:00 every 5 min) -> 11:40
    const rushLunch = new Date("2026-12-28T11:37:00+07:00");
    expect(getNextTramDeparture(red, rushLunch, "th").nextDeparture).toBe("11:40");
    expect(getNextTramDeparture(blue, rushLunch, "th").nextDeparture).toBe("11:40");

    // 13:02 BKK (off-peak afternoon): Red has no :00 -> 13:10; Blue every 15 min -> 13:15
    const earlyAfternoon = new Date("2026-12-28T13:02:00+07:00");
    const redAfternoon = getNextTramDeparture(red, earlyAfternoon, "th");
    const blueAfternoon = getNextTramDeparture(blue, earlyAfternoon, "th");
    expect(redAfternoon.isRushHour).toBe(false);
    expect(redAfternoon.nextDeparture).toBe("13:10");
    expect(redAfternoon.minutesUntilDeparture).toBe(8);
    expect(blueAfternoon.nextDeparture).toBe("13:15");
    expect(blueAfternoon.minutesUntilDeparture).toBe(13);

    // 09:55 BKK: Red skips 10:00 -> next is 10:10; Blue has 10:00 -> next is 10:00
    const lateNine = new Date("2026-12-28T09:55:00+07:00");
    expect(getNextTramDeparture(red, lateNine, "th").nextDeparture).toBe("10:10");
    expect(getNextTramDeparture(blue, lateNine, "th").nextDeparture).toBe("10:00");

    // 17:46 BKK: Red still has 17:50 last trip; Blue already closed after 17:45
    const eveningEdge = new Date("2026-12-28T17:46:00+07:00");
    const redEdge = getNextTramDeparture(red, eveningEdge, "th");
    const blueEdge = getNextTramDeparture(blue, eveningEdge, "th");
    expect(redEdge.inService).toBe(true);
    expect(redEdge.nextDeparture).toBe("17:50");
    expect(blueEdge.inService).toBe(false);
    expect(blueEdge.nextDeparture).toBe("07:30");

    // 20:00 BKK: Both lines closed
    const night = new Date("2026-12-28T20:00:00+07:00");
    expect(getNextTramDeparture(red, night, "en").inService).toBe(false);
    expect(getNextTramDeparture(blue, night, "zh").inService).toBe(false);
  });

  it("simulates independent Red & Blue tram states and recommends the right line for destinations", () => {
    const data = getWorkspaceInitialLocations("mju_campus");
    const lines = data.tramLines!;
    const noon = new Date("2026-12-28T12:12:00+07:00");
    const states = getMultiLineTramStates(lines, 5, noon, "th");

    expect(states).toHaveLength(2);
    expect(states.map((s) => s.lineId)).toEqual(["red", "blue"]);
    expect(states[0].lat).not.toBe(states[1].lat);
    expect(states[0].schedule.inService).toBe(true);
    expect(states[1].schedule.inService).toBe(true);

    // Green Canteen -> Blue Line only
    const greenCanteenLines = findTramLinesForDestination("กรีนแคนทีน", lines);
    expect(greenCanteenLines.map((l) => l.id)).toEqual(["blue"]);

    // 80th Anniversary Building -> Red Line only
    const bldg80Lines = findTramLinesForDestination("อาคารเรียนรวม 80 ปี", lines);
    expect(bldg80Lines.map((l) => l.id)).toEqual(["red"]);

    // Chutiwat Building -> Interchange (both Red & Blue)
    const chutiwatLines = findTramLinesForDestination("อาคารชูติวัตร", lines);
    expect(chutiwatLines.map((l) => l.id)).toEqual(["red", "blue"]);
  });

  it("retrieves updated dual-line tram knowledge and new MJU stops in TH, EN, and ZH", () => {
    const thRes = retrieveContext("ไปโรงอาหารกรีนแคนทีนขึ้นรถรางสายสีไหน รอบสุดท้ายกี่โมง", "student", {
      workspaceId: "mju_campus",
    });
    expect(thRes.knowledge.some((d) => d.id === "doc-004")).toBe(true);
    expect(thRes.contextText).toContain("สายสีแดง");
    expect(thRes.contextText).toContain("สายสีน้ำเงิน");
    expect(thRes.contextText).toContain("17:50");
    expect(thRes.contextText).toContain("17:45");

    const enRes = retrieveContext("Which campus shuttle red line or blue line goes to Green Canteen?", "visitor", {
      workspaceId: "mju_campus",
    });
    expect(enRes.knowledge.some((d) => d.id === "doc-004")).toBe(true);

    const zhRes = retrieveContext("梅州大学红线和蓝线校车几点发车？", "visitor", {
      workspaceId: "mju_campus",
    });
    expect(zhRes.knowledge.some((d) => d.id === "doc-004")).toBe(true);
  });
});
