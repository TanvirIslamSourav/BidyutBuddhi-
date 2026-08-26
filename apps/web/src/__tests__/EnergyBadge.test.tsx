import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { EnergyBadge } from "@/components/EnergyBadge";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";

function wrap(ui: React.ReactNode) {
  return render(<LocaleProvider>{ui}</LocaleProvider>);
}

describe("EnergyBadge", () => {
  it("renders low with localized label", () => {
    wrap(<EnergyBadge status={{ status: "low", currentKwh: 0.2, medianKwh: 0.5, ratio: 0.4 }} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
  it("renders high with localized label", () => {
    wrap(<EnergyBadge status={{ status: "high", currentKwh: 1.2, medianKwh: 0.5, ratio: 2.4 }} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
  it("passes aria-label", () => {
    wrap(<EnergyBadge status={{ status: "moderate", currentKwh: 0.6, medianKwh: 0.5, ratio: 1.2 }} />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-label");
  });
  it("renders idle when status is null", () => {
    wrap(<EnergyBadge status={null} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });
});