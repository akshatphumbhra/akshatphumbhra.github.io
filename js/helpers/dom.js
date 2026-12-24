export const byId = id => document.getElementById(id);

/** Change text only when it differs, so the browser doesn't redo the layout every frame. */
export function setText(element, text) {
  if (element.textContent !== text) element.textContent = text;
}

export function makeButton(className, text, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = text;
  button.onclick = onClick;
  return button;
}
