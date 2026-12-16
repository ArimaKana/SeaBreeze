// Every visit opens on the start page. Its button breathes, so do not wait for it to rest.
export const startButton = (page) => page.getByRole('button', { name: '点击开始', exact: true })
export const enter = (page) => startButton(page).click({ force: true })
