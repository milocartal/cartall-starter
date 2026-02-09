"use client";

import Image, { type ImageLoader } from "next/image";
import { useState } from "react";

interface CustomImageProps {
	src: string;
	alt: string;
	width?: number;
	height?: number;
	className?: string;
	loader?: ImageLoader;
	fallback?: string;
}

const CustomImage: React.FC<CustomImageProps> = ({
	src,
	alt,
	loader,
	width = 500,
	height = 500,
	className,
	fallback = "/assets/indisponible.svg",
}) => {
	const [imgSrc, setImgSrc] = useState(src);

	return (
		<Image
			alt={alt}
			className={className}
			height={height}
			loader={loader}
			onError={() => setImgSrc(fallback)}
			src={imgSrc}
			width={width} // chemin de l'image de fallback
		/>
	);
};

export default CustomImage;
