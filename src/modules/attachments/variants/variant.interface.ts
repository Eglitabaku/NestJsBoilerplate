export interface VariantTransformation {
  width?: number;
  height?: number;
  fit?: "cover" | "contain" | "fill" | "inside" | "outside";
  format?: "jpeg" | "png" | "webp" | "avif";
  quality?: number;
}

export interface VariantDefinition {
  name: string;
  transformations: VariantTransformation;
}

export const DEFAULT_VARIANTS: Record<string, VariantDefinition> = {
  thumbnail: {
    name: "thumbnail",
    transformations: {
      width: 150,
      height: 150,
      fit: "cover",
      format: "webp",
      quality: 80,
    },
  },
  small: {
    name: "small",
    transformations: {
      width: 320,
      height: 320,
      fit: "inside",
      format: "webp",
      quality: 80,
    },
  },
  medium: {
    name: "medium",
    transformations: {
      width: 640,
      height: 640,
      fit: "inside",
      format: "webp",
      quality: 85,
    },
  },
  large: {
    name: "large",
    transformations: {
      width: 1280,
      height: 1280,
      fit: "inside",
      format: "webp",
      quality: 85,
    },
  },
};
