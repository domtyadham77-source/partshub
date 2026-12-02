import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach,beforeEach } from "vitest";

// Keep the legacy English assertions stable; production first-time visitors default to Arabic.
beforeEach(() => localStorage.setItem("partshub-language", "en"));

// Keep each test isolated; Vitest does not expose Jest globals by default.
afterEach(() => cleanup());
