# «Мама дома» — паспорта персонажей и стиль для ИИ-кадров

Вставляются дословно в каждый промпт. Персонажи свои: овальная голова с вихром/пучком,
отличительные вещи (худи, пальто, пакет «М»), а не копия чужих героев.

## STYLE (стиль-блок, хоррор)

```
Vertical 9:16 frame. Environment: stylized 3D game-engine render, Unreal Engine look, night interior
of a small post-Soviet panel-block apartment (worn parquet, patterned wallpaper, wooden wardrobe,
old fridge, coat hooks), soft global illumination, ONE warm practical light source (amber #FFC478)
against deep blue-black darkness (#030614 to #24406e), volumetric light, subtle bloom, shallow depth
of field, cinematic, high contrast, light film grain. Characters are flat 2D cartoon characters with
thick dark outline and soft cel shading, lit by the scene light, casting soft contact shadows.
No text overlays, no subtitles, no watermark.
```

## HERO — рассказчик, 15 лет

```
HERO: 15-year-old boy, flat 2D cartoon: large slightly oval off-white head, small black dot eyes,
thin expressive eyebrows, simple line mouth, messy dark-brown hair tuft with one strand over the
forehead, oversized charcoal-grey hoodie with hood down, dark jeans, white sneakers, thin black
stick arms and legs, thick dark outline, soft cel shading.
```

## CREATURE — существо в облике мамы (молчит)

```
CREATURE: woman in her 40s in the same flat 2D cartoon style: large off-white head, dark hair in a
tight bun, long beige trench coat, holds a plastic shopping bag with a red letter "М" logo.
WRONG details: eyes are two large glossy solid-black ovals, smile far too wide reaching almost to
the ears with tiny even teeth, head tilted at an unnatural angle, never blinks, perfectly still.
```

Без пальто (серия 3, пальто висит на стуле): заменить `long beige trench coat` на
`plain dark-grey knitted dress, bare thin black arms slightly too long`.

## Лист референсов (генерируется один раз, утверждается автором)

```
[STYLE] Character reference sheet on neutral dark-grey background, same character shown three
times: front view, three-quarter view, side profile, full body, consistent proportions. [HERO]
```
То же для `[CREATURE]` (без пальто — отдельный вариант в пальто, т.к. в серии 3 пальто снято).
Файлы: `mama/refs/hero.png`, `mama/refs/creature_coat.png`, `mama/refs/creature_nocoat.png`.
