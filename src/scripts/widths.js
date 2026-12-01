// Widths a page carries in data-w (percent): the content security policy blocks style attributes, not a script's styles
export const setWidths = (root) => root.querySelectorAll('[data-w]').forEach((el) => { el.style.width = el.dataset.w + '%'; });
