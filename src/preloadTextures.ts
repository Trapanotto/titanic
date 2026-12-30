// Only animated desktop covers need the full textures before a selection.
export function preloadDesktopTextures() {
  const textures = document.querySelector<HTMLTemplateElement>('#coverTextures')!
  document.head.append(textures.content.cloneNode(true))
}
