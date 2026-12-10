Sources: the list at the end of a blog post, at #sources. Each row is a mint [01] index, the title (opens in a new tab), the domain on the right, and a gray line with publisher · note. Dashed gray rules between rows, like a terminal table.

```jsx
<p>… point-to-point communication<Cite n={1} />.</p>
<Sources items={[{ title: "Topology options", publisher: "Bluetooth SIG", url: "https://www.bluetooth.com/…" }]} />
```

- Cite n={1} renders a small mint [1] that jumps to #source-1; "↩ back" in the row jumps back to #cite-1.
- Set cited: false on a source nothing in the text points to.
- Numbers come from list order; keep Cite numbers in sync.
- In RichText: `{ type: "sources", items }`.

LinkList: links in the post body (the Expo docs to follow, "you can find the code here"). Never use a bare URL as link text: give it a title, and LinkList prints the short URL in gray underneath (GitHub permalinks read as `github.com/owner/repo · app.json#L10`).

```jsx
<LinkList label="Code" items={[{ title: "Mobile code", url: "https://github.com/cjoshmartin/pokemon-mobile/tree/main" }]} />
```
- In RichText: `{ type: "links", label, items }`.
