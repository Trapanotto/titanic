// Strong desktops animate the cover. Limited laptops use the same full
// textures, but start the requests only once the visitor chooses a tour.
export function preloadDesktopTextures() {
  const textures = document.querySelector<HTMLTemplateElement>('#coverTextures')!
  document.head.append(textures.content.cloneNode(true))
}
