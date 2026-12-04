type ThemedIconProps = {
  light: string;
  dark: string;
  alt: string;
};

/** Shows the light or dark drawing of an icon to match the current theme, without waiting for scripts. */
export function ThemedIcon({ light, dark, alt }: ThemedIconProps) {
  return (
    <>
      <img src={light} alt={alt} className="dark:hidden" />
      <img src={dark} alt={alt} className="hidden dark:block" />
    </>
  );
}
