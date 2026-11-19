import {afterEach} from "vitest";
import {cleanup} from "@testing-library/react";
import '@testing-library/jest-dom/vitest'

HTMLDialogElement.prototype.showModal = function () {
    this.open = true
}
afterEach(cleanup)