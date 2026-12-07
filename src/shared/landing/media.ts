/**
 * Imágenes de la landing.
 * Los slides repiten la misma URL para previsualizar el carrusel;
 * cambiar cada `src` por su imagen definitiva cuando estén listas.
 */
export type LandingSlide = {
  src: string;
  alt: string;
};

const heroImage =
  "https://images.pexels.com/photos/4774659/pexels-photo-4774659.jpeg?auto=compress&cs=tinysrgb&w=1600";

export const landingMedia = {
  logo: "https://cdn-icons-png.flaticon.com/128/10351/10351661.png",
  heroSlides: [
    { src: heroImage, alt: "Operación de transporte interprovincial" },
    { src: heroImage, alt: "Atención en la taquilla de la agencia" },
    { src: heroImage, alt: "Despacho de la unidad en la terminal" },
  ] satisfies LandingSlide[],
};
