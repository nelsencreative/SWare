import { HttpTypes } from "@medusajs/types";

export const isSimpleProduct = (product: HttpTypes.StoreProduct): boolean => {
    return product.options?.length === 1 && product.options[0].values?.length === 1;
}

export const PRODUCT_CARD_DESCRIPTION_MAX_LENGTH = 100;

export const getProductDescriptionSnippet = (
  description?: string | null
): string => {
  const normalized = (description ?? "").replace(/\s+/g, " ").trim();

  if (!normalized) {
    return "";
  }

  const maxBase = PRODUCT_CARD_DESCRIPTION_MAX_LENGTH - 3;
  const cleanedEnd = (value: string) =>
    value.replace(/[.,;:!?]+$/g, "").trimEnd();

  if (normalized.length <= maxBase) {
    return `${cleanedEnd(normalized)}...`;
  }

  const cut = normalized.slice(0, maxBase).replace(/\s+\S*$/g, "").trimEnd();

  return `${cleanedEnd(cut)}...`;
};