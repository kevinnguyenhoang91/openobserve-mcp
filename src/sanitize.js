function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeFieldName(field) {
  return String(field).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function maskSensitiveDataInternal(value, normalizedMaskFields) {
  if (Array.isArray(value)) {
    return value.map((item) => maskSensitiveDataInternal(item, normalizedMaskFields));
  }

  if (!isObject(value)) {
    return value;
  }

  const result = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (normalizedMaskFields.has(normalizeFieldName(key))) {
      result[key] = "***";
      continue;
    }

    result[key] = maskSensitiveDataInternal(nestedValue, normalizedMaskFields);
  }

  return result;
}

export function maskSensitiveData(value, maskFields) {
  const normalizedMaskFields = new Set(maskFields.map((field) => normalizeFieldName(field)));
  return maskSensitiveDataInternal(value, normalizedMaskFields);
}
