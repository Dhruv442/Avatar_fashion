import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
afterEach(() => { cleanup(); vi.restoreAllMocks() })
HTMLElement.prototype.scrollIntoView = vi.fn()
if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () {this.open = true}
if (!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close = function () {this.open = false}
