# Emoji artwork

Only the pictures PartyDeck uses, shipped as SVG so every phone, laptop and TV
shows the same art instead of each device's own emoji.

- `noto/`: Noto Color Emoji by Google, from github.com/googlefonts/noto-emoji
  (`2D/svg`). Apache License 2.0 (no on-screen credit needed). Illustrator
  editing data and comments were removed; the drawings are unchanged.

To add one: take `2D/svg/emoji_u<codepoint>.svg` from that repo, check it has
no scripts or external references, and save it here as `<id>.svg`.
