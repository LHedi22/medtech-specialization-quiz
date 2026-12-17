import { describe, expect, it } from "vitest";
import { parseChoices, toProgram } from "./choices-csv";

describe("toProgram", () => {
  it("reads codes and full names in English and French", () => {
    expect(toProgram("SE")).toBe("SE");
    expect(toProgram("cse")).toBe("CSE");
    expect(toProgram("Génie logiciel")).toBe("SE");
    expect(toProgram("Computer Systems Engineering")).toBe("CSE");
    expect(toProgram("Systèmes informatiques")).toBe("CSE");
    expect(toProgram("Énergies renouvelables")).toBe("RE");
    expect(toProgram("Renewable Energy Engineering")).toBe("RE");
    expect(toProgram("Medicine")).toBeNull();
  });
});

describe("parseChoices", () => {
  it("parses a comma file with extra columns", () => {
    const r = parseChoices("Name,Email,Program\nAli,ALI@medtech.tn,SE\nSara,sara@medtech.tn,RE\n");
    expect(r).toEqual({
      ok: true,
      rows: [
        { email: "ali@medtech.tn", program: "SE" },
        { email: "sara@medtech.tn", program: "RE" },
      ],
      errors: [],
    });
  });

  it("parses a French Excel export with semicolons, quotes and a BOM", () => {
    const r = parseChoices(
      '\uFEFFNom;Courriel;Filière\r\n"Ben Ali; Sami";sami@medtech.tn;"Génie logiciel"\r\n',
    );
    expect(r.ok && r.rows).toEqual([{ email: "sami@medtech.tn", program: "SE" }]);
  });

  it("reports bad lines by number without stopping", () => {
    const r = parseChoices(
      "email,program\nnot-an-email,SE\na@medtech.tn,Medicine\nb@medtech.tn,CSE\nB@medtech.tn,RE\n",
    );
    expect(r.ok && r.rows).toEqual([{ email: "b@medtech.tn", program: "CSE" }]);
    expect(r.ok && r.errors).toEqual([
      { line: 2, reason: "email" },
      { line: 3, reason: "program" },
      { line: 5, reason: "duplicate" },
    ]);
  });

  it("refuses files without the needed columns or rows", () => {
    expect(parseChoices("name,year\nAli,2027")).toEqual({ ok: false, reason: "header" });
    expect(parseChoices("email,program\n")).toEqual({ ok: false, reason: "empty" });
  });
});

it("reads tab-separated files and refuses one column used for both fields", () => {
  const tab = parseChoices("email\tprogram\nali@x.tn\tSE\n");
  expect(tab.ok && tab.rows).toEqual([{ email: "ali@x.tn", program: "SE" }]);
  expect(parseChoices("e-mail program choice\nali@x.tn SE\n")).toEqual({
    ok: false,
    reason: "header",
  });
});
