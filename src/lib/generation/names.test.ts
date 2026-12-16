import { describe, expect, it } from "vitest";
import { findDuplicates, similarName } from "./names";

describe("similarName", () => {
  it("reconnaît les variantes d'un même module", () => {
    expect(
      similarName(
        "Alerte précoce d'insuffisance rénale aiguë",
        "Alerte précoce de l'insuffisance rénale aiguë",
      ),
    ).toBe(true);
    expect(similarName("Transmission au DPI", "Transmission des données au DPI")).toBe(true);
  });

  it("garde des modules réellement différents", () => {
    expect(similarName("Facturation", "Pilotage de la pompe de dialyse")).toBe(false);
    expect(similarName("Alerte précoce", "Export PDF")).toBe(false);
  });
});

describe("findDuplicates", () => {
  it("renvoie les paires d'un dossier", () => {
    expect(
      findDuplicates([
        "Facturation",
        "Alerte précoce d'insuffisance rénale aiguë",
        "Alerte précoce de l'insuffisance rénale aiguë",
      ]),
    ).toEqual([["Alerte précoce d'insuffisance rénale aiguë", "Alerte précoce de l'insuffisance rénale aiguë"]]);
  });
});
