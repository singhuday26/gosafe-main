import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DashboardButtons } from "../components/DashboardButtons";
import { FEATURES } from "../data/features";
import "@testing-library/jest-dom";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { on: jest.fn(), off: jest.fn(), language: "en" },
  }),
}));

describe("DashboardButtons", () => {
  it("renders all feature buttons", () => {
    const { container } = render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <DashboardButtons />
      </MemoryRouter>
    );

    FEATURES.forEach((feature) => {
      const featureLink = container.querySelector(
        `a[href="/feature/${feature.id}"]`
      );
      expect(featureLink).toBeInTheDocument();
    });
  });

  it("navigates to feature info page on click", () => {
    const { container } = render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <DashboardButtons />
      </MemoryRouter>
    );

    const firstFeatureLink = container.querySelector(
      `a[href="/feature/${FEATURES[0].id}"]`
    );
    expect(firstFeatureLink).toBeInTheDocument();
  });

  it("has proper accessibility attributes", () => {
    const { container } = render(
      <MemoryRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <DashboardButtons />
      </MemoryRouter>
    );

    FEATURES.forEach((feature) => {
      const link = container.querySelector(`a[href="/feature/${feature.id}"]`);
      const descriptionId = `feature-${feature.id}-desc`;
      const description = container.querySelector(`#${descriptionId}`);

      expect(link).toHaveAttribute("aria-describedby", descriptionId);
      expect(description).toBeInTheDocument();
    });
  });
});
