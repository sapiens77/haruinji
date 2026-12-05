export async function resolve(specifier, context, nextResolve) {
  const bare = specifier.startsWith("./") || specifier.startsWith("../");
  const hasExtension = /\.[a-z]+$/i.test(specifier);
  if (bare && !hasExtension) return nextResolve(`${specifier}.ts`, context);
  // Node ESM은 JSON import에 `with { type: "json" }`를 요구한다. 앱 코드는 평범한 import를 그대로 쓴다(Next·tsc용).
  if (bare && specifier.endsWith(".json")) return { ...(await nextResolve(specifier, context)), importAttributes: { type: "json" } };
  return nextResolve(specifier, context);
}
