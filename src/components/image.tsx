"use client";

import Image, { type ImageLoader } from "next/image";
import { useState } from "react";

/**
 * Props pour le composant CustomImage.
 * Permet de configurer une image Next.js avec gestion automatique des erreurs de chargement.
 */
interface CustomImageProps {
  /** URL source de l'image à afficher */
  src: string;
  /** Texte alternatif pour l'accessibilité et le SEO */
  alt: string;
  /** Largeur de l'image en pixels (défaut: 500) */
  width?: number;
  /** Hauteur de l'image en pixels (défaut: 500) */
  height?: number;
  /** Classes CSS Tailwind à appliquer à l'image */
  className?: string;
  /** Fonction de chargement personnalisée pour Next.js Image */
  loader?: ImageLoader;
  /** URL de l'image de secours en cas d'erreur de chargement (défaut: "/assets/indisponible.svg") */
  fallback?: string;
}

/**
 * Composant Image personnalisé avec gestion automatique des erreurs.
 * Affiche une image de secours (fallback) si l'image principale ne peut pas être chargée.
 * Utilise le composant Next.js Image pour l'optimisation automatique.
 *
 * @param props - Les propriétés du composant
 * @returns Une image Next.js avec gestion d'erreur intégrée
 *
 * @example
 * ```tsx
 * // Utilisation basique
 * <CustomImage
 *   src="/images/avatar.jpg"
 *   alt="Photo de profil"
 *   width={200}
 *   height={200}
 * />
 *
 * // Avec fallback personnalisé
 * <CustomImage
 *   src="/images/product.jpg"
 *   alt="Photo du produit"
 *   width={400}
 *   height={300}
 *   fallback="/images/no-product.png"
 *   className="rounded-lg shadow-md"
 * />
 * ```
 */
const CustomImage: React.FC<CustomImageProps> = ({
  src,
  alt,
  loader,
  width = 500,
  height = 500,
  className,
  fallback = "/assets/indisponible.svg"
}) => {
  // État local pour gérer le changement de source en cas d'erreur
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <Image
      alt={alt}
      className={className}
      height={height}
      loader={loader}
      // Remplace l'image par le fallback si le chargement échoue
      onError={() => setImgSrc(fallback)}
      src={imgSrc}
      width={width}
    />
  );
};

export default CustomImage;
