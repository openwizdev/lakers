import { expect, it } from "vitest";
import { disagreeingSources as sample } from "../../src/contract/fixtures";
import { compareSources } from "./crosscheck";
import { notAvailable } from "../../src/contract/source";

it("selects the fresher game, and reports only differing fields", async () => {
  const sources = [sample.firstReading, sample.secondReading];
  const result = await compareSources(sources.map(({ name, updatedAt }, i) => ({
    name,
    read: async () => ({ kind: "available", updatedAt, data: i === 0 ? sample.first : sample.second } as const),
  })), (game) => game);
  expect(result).toMatchObject({ data: sample.first, sources: { kind: "compared", disagreements: [
    { field: "score.home", selectedValue: 74, otherValue: 76 },
    { field: "clock", selectedValue: 351, otherValue: 357 },
  ] } });
  const read = async () => ({ kind: "available", updatedAt: sample.firstReading.updatedAt, data: sample.first } as const);
  expect(await compareSources([{ name: "A", read }, { name: "B", read }], (game) => game))
    .toMatchObject({ sources: { kind: "compared", disagreements: [] } });
  expect(await compareSources([{ name: "A", read: async () => { throw new Error("synthetic"); } },
    { name: "B", read }], (game) => game)).toMatchObject({ sources: { kind: "single-source", selected: { name: "B" } } });
  expect(await compareSources([{ name: "A", read }, { name: "B", read: async () => notAvailable }], (game) => game))
    .toMatchObject({ sources: { kind: "single-source" } });
});
