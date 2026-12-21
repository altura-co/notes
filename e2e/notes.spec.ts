import { expect, type Page, test } from '@playwright/test';

const serverURL = 'http://127.0.0.1:8793/fate';

const listNotes = async (page: Page) => {
  const response = await page.request.post(serverURL, {
    data: {
      operations: [
        {
          args: { first: 100 },
          id: '1',
          kind: 'list',
          name: 'notes',
          select: ['id', 'content', 'title'],
        },
      ],
      version: 4,
    },
  });
  const body = await response.json();
  const [{ data }] = body.results;

  return (data.items as Array<{ node: { content: string; id: string; title: string } }>).map(
    ({ node }) => node,
  );
};

const deleteAllNotes = async (page: Page) => {
  const notes = await listNotes(page);
  if (!notes.length) {
    return;
  }

  await page.request.post(serverURL, {
    data: {
      operations: notes.map(({ id }, index) => ({
        id: String(index),
        input: { id },
        kind: 'mutation',
        name: 'note.delete',
        select: ['id'],
      })),
      version: 4,
    },
  });
};

const sheet = (page: Page) => page.getByRole('textbox', { name: 'Note' });
const stamp = (page: Page) => page.getByTestId('note-id');
const status = (page: Page) => page.getByTestId('save-status');
const editorText = (page: Page) =>
  sheet(page).evaluate((element) =>
    Array.from(element.querySelectorAll('.cm-line'))
      .map((line) =>
        Array.from(line.childNodes)
          .filter((node) => !(node instanceof Element && node.classList.contains('cm-placeholder')))
          .map((node) => node.textContent ?? '')
          .join(''),
      )
      .join('\n'),
  );
const expectEditorText = (page: Page, expected: string) =>
  expect.poll(() => editorText(page)).toBe(expected);

test.beforeEach(async ({ page }) => {
  await deleteAllNotes(page);
});

test('opening /new writes nothing and shows no id', async ({ page }) => {
  await page.goto('/new');

  await expect(sheet(page)).toBeFocused();
  await expectEditorText(page, '');
  await page.waitForTimeout(1500);

  await expect(stamp(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/new$/);
  expect(await listNotes(page)).toHaveLength(0);
});

test('whitespace alone never creates a note', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('   \n  ');
  await page.waitForTimeout(1500);

  await expect(stamp(page)).toHaveCount(0);
  expect(await listNotes(page)).toHaveLength(0);
});

test('the id is stamped only after typing and the first autosave', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('Groceries');

  await expect(stamp(page)).toHaveCount(0);
  expect(await listNotes(page)).toHaveLength(0);

  await expect(status(page)).toHaveText('Saved');
  await expect(page).toHaveURL(/\/n\/[\w-]+$/);

  const [note, ...others] = await listNotes(page);
  expect(others).toHaveLength(0);
  expect(note.content).toBe('Groceries');
  expect(page.url().endsWith(`/n/${note.id}`)).toBe(true);
  await expect(stamp(page)).toHaveText(note.id.slice(0, 8));
});

test('typing through the stamp keeps focus, caret and every character', async ({ page }) => {
  await page.route('**/fate', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  await page.goto('/new');

  const text = 'The quick brown fox jumps over the lazy dog, twice over, without stopping.';
  await sheet(page).pressSequentially(text, { delay: 45 });

  await expect(sheet(page)).toBeFocused();
  await expectEditorText(page, text);
  await expect(status(page)).toHaveText('Saved');
  await expect
    .poll(async () => (await listNotes(page)).map(({ content }) => content))
    .toEqual([text]);
});

test('each visit to /new is a new note and both are listed on /home', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('First note\nwith a body');
  await expect(status(page)).toHaveText('Saved');

  await page.goto('/new');
  await expectEditorText(page, '');
  await expect(stamp(page)).toHaveCount(0);
  await sheet(page).pressSequentially('Second note');
  await expect(status(page)).toHaveText('Saved');

  await page.goto('/home');
  const rows = page.getByRole('list', { name: 'Notes' }).getByTestId('note-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Second note');
  await expect(rows.nth(1)).toContainText('First note');
  await expect(rows.nth(1)).toContainText('with a body');
});

test('New note in the header gives a fresh sheet after a stamped one', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('Stamped');
  await expect(stamp(page)).toBeVisible();

  await page.getByRole('link', { name: 'New note' }).click();

  await expect(page).toHaveURL(/\/new$/);
  await expectEditorText(page, '');
  await expect(stamp(page)).toHaveCount(0);
  await expect(sheet(page)).toBeFocused();
});

test('leaving right after typing still saves', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('Saved on the way out');
  await page.getByRole('link', { name: 'Notes', exact: true }).click();

  await expect(page.getByTestId('note-row')).toHaveCount(1);
  await expect(page.getByTestId('note-row')).toContainText('Saved on the way out');
  await expect
    .poll(async () => (await listNotes(page)).map(({ content }) => content))
    .toEqual(['Saved on the way out']);
});

test('reopening a note from /home edits the same note', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('Draft');
  await expect(status(page)).toHaveText('Saved');
  const [{ id }] = await listNotes(page);

  await page.goto('/home');
  await page.getByTestId('note-row').getByRole('link').first().click();
  await expect(page).toHaveURL(new RegExp(`/n/${id}$`));
  await expectEditorText(page, 'Draft');

  await sheet(page).press('End');
  await sheet(page).pressSequentially(' two');
  await expect(status(page)).toHaveText('Saved');

  await page.reload();
  await expectEditorText(page, 'Draft two');
  const notes = await listNotes(page);
  expect(notes.map(({ content }) => content)).toEqual(['Draft two']);
  expect(notes[0].id).toBe(id);
});

test('deleting from /home removes the note', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('Throwaway');
  await expect(status(page)).toHaveText('Saved');

  await page.goto('/home');
  const row = page.getByTestId('note-row');
  await row.hover();
  await row.getByRole('button', { name: 'Delete note' }).click();
  await expect(page.getByRole('alertdialog', { name: 'Delete this note?' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();

  await expect(page.getByText('No notes yet')).toBeVisible();
  await expect.poll(async () => (await listNotes(page)).length).toBe(0);
});

test('an unknown id shows not found', async ({ page }) => {
  await page.goto('/n/does-not-exist');

  await expect(page.getByText('Note not found')).toBeVisible();
});

test('/ opens a new sheet', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/new$/);
  await expect(sheet(page)).toBeFocused();
});

test('a lost create response does not duplicate the note on retry', async ({ page }) => {
  let dropped = false;
  await page.route('**/fate', async (route) => {
    if (dropped) {
      await route.continue();
      return;
    }

    dropped = true;
    await route.fetch();
    await route.abort();
  });
  await page.goto('/new');
  await sheet(page).pressSequentially('Only once');

  await expect(status(page)).toHaveText('Saved', { timeout: 15_000 });
  expect((await listNotes(page)).map(({ content }) => content)).toEqual(['Only once']);
});

test('closing the tab right after typing still saves', async ({ context, page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('Closed in a hurry');
  await page.close({ runBeforeUnload: true });

  const other = await context.newPage();
  await expect
    .poll(async () => (await listNotes(other)).map(({ content }) => content))
    .toEqual(['Closed in a hurry']);
});

test('markdown syntax stays visible and tones down outside the editor', async ({ page }) => {
  const markdown = '# Heading with **bold** and [link](https://example.com)';
  await page.goto('/new');
  await sheet(page).pressSequentially(markdown);
  await expect(status(page)).toHaveText('Saved');
  await expectEditorText(page, markdown);

  const markup = sheet(page).locator('.cm-md-markup').first();
  await expect(markup).toHaveText('#');
  await expect(markup).toHaveCSS('opacity', '1');

  await status(page).click();
  await expect(sheet(page)).not.toBeFocused();
  await expectEditorText(page, markdown);
  await expect(markup).toHaveCSS('opacity', '0.4');

  await sheet(page).click();
  await expect(markup).toHaveCSS('opacity', '1');
});

test('links stand out from note text', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially('https://example.com/docs');
  await expect(status(page)).toHaveText('Saved');

  const link = sheet(page).locator('.cm-md-link').first();
  await expect(link).toHaveText('https://example.com/docs');
  await expect(link).toHaveCSS('text-decoration-line', 'underline');

  const colors = await link.evaluate((element) => ({
    link: getComputedStyle(element).color,
    text: getComputedStyle(element.closest('.cm-content')!).color,
  }));
  expect(colors.link).not.toBe(colors.text);
});

test('hovering a link offers opening it in a new tab', async ({ page }) => {
  const url = 'https://example.com/docs';
  await page.goto('/new');
  await sheet(page).pressSequentially(`[Docs](${url})`);
  await expect(status(page)).toHaveText('Saved');

  await sheet(page).getByText('Docs', { exact: true }).hover();

  const tooltip = page.getByRole('link', { name: 'Open in new tab' });
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveAttribute('href', url);
  await expect(tooltip).toHaveAttribute('target', '_blank');
});

test('notes list strips markdown syntax from titles and excerpts', async ({ page }) => {
  await page.goto('/new');
  await sheet(page).pressSequentially(
    '## Heading with **bold** and [link](https://example.com)\n- first item\n`code` snippet',
  );
  await expect(status(page)).toHaveText('Saved');

  await page.goto('/home');
  const row = page.getByTestId('note-row');
  await expect(row).toContainText('Heading with bold and link');
  await expect(row).toContainText('first item');
  await expect(row).toContainText('code snippet');
  await expect(row).not.toContainText('##');
  await expect(row).not.toContainText('**');
  await expect(row).not.toContainText('[link]');
  await expect(row).not.toContainText('- first');
  await expect(row).not.toContainText('`');
});
