import { expect, test, type Page } from '@playwright/test'

const confirm = (page: Page, label: string | RegExp) => page.getByRole('dialog').getByRole('button', { name: label }).click()
const skipPhotos = async (page: Page) => {
  await page.getByRole('button', { name: /Ahora no/ }).click()
}
async function openGift(page: Page) {
  await page.getByRole('button', { name: 'Abrir la caja de regalo' }).click()
  await page.getByRole('button', { name: 'Ya lo recibí' }).click()
}
const goChapter = (page: Page, id: string) => page.goto(`/cumpleanera/capitulo/${id}`)

test.beforeEach(async ({ page }) => {
  await page.goto('/cumpleanera')
  await page.evaluate(async () => {
    localStorage.clear()
    sessionStorage.clear()
    for (const db of (await indexedDB.databases?.()) ?? []) if (db.name) indexedDB.deleteDatabase(db.name)
  })
})

test('/ redirige a /cumpleanera y no hay enlaces al panel', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/cumpleanera$/)
  await expect(page.getByRole('button', { name: 'Comenzar nuestra aventura' })).toBeVisible()
  expect(await page.locator('a[href^="/admin"]').count()).toBe(0)
})

test('recorrido completo en móvil con sincronización a una segunda pestaña', async ({ page, context }) => {
  await page.goto('/cumpleanera')
  await page.getByRole('button', { name: 'Comenzar nuestra aventura' }).click()
  await expect(page.getByRole('heading', { name: /ramo/i })).toBeVisible()
  await page.getByRole('button', { name: 'Continuar' }).click()
  await skipPhotos(page)

  // Mapa
  await expect(page.getByRole('link', { name: /Capítulo 2/ })).toBeVisible()

  // Segunda pestaña (otro "dispositivo" en el mismo navegador)
  const admin = await context.newPage()
  await admin.goto('/admin')
  await expect(admin.getByText('Modo demostración local')).toBeVisible()

  // Capítulo 2: desayuno
  await goChapter(page, 'breakfast')
  await page.getByRole('button', { name: 'Descubrir mi desayuno' }).click()
  await page.getByRole('button', { name: 'Hemos terminado el desayuno' }).click()
  await skipPhotos(page)
  await expect(admin.getByText(/Completó: /).first()).toBeVisible()

  // Capítulo 3: tres actividades en casa en orden libre
  await goChapter(page, 'home')
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: /^Elegir: / }).first().click()
    await confirm(page, '¡Sí, esta!')
    await page.getByRole('button', { name: '¡Terminamos!' }).click()
    await openGift(page)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await skipPhotos(page)
  }

  // Capítulo 4: cartas
  await goChapter(page, 'outdoor')
  await page.getByTestId('card-0').click()
  await expect(page.getByRole('button', { name: '¡Acepto este plan!' })).toBeVisible()
  // usar comodín → elegir otra carta → confirmar
  await page.getByRole('button', { name: /Usar un comodín/ }).click()
  await page.getByTestId('card-1').click()
  await confirm(page, 'Sí, descubrir esta carta')
  await expect(page.getByText(/te queda 1|quedan 1/).or(page.getByRole('button', { name: /queda 1/ }))).toBeVisible()
  await page.getByRole('button', { name: '¡Acepto este plan!' }).click()
  await confirm(page, '¡Sí, este es el plan!')
  await expect(page.getByRole('button', { name: 'Terminamos la aventura' })).toBeVisible()
  // recarga: el estado persiste
  await page.reload()
  await page.getByRole('button', { name: 'Terminamos la aventura' }).click()
  await skipPhotos(page)

  // Capítulo 5: comida
  await goChapter(page, 'lunch')
  await page.getByRole('button', { name: /^La|^El|^Un|^Una|\./ }).first().click()
  await page.getByRole('button', { name: '¡Esto se me antoja!' }).click()
  await confirm(page, '¡Sí, a comer!')
  await page.getByRole('button', { name: 'Terminamos de comer' }).click()
  await skipPhotos(page)

  // Capítulo 6: postre
  await goChapter(page, 'dessert')
  await page.getByRole('button', { name: 'Descubrir mi postre' }).click()
  await page.getByRole('button', { name: 'Terminamos el postre' }).click()
  await skipPhotos(page)

  // Capítulo 7: final
  await goChapter(page, 'final')
  await page.getByRole('button', { name: 'Descubrir mi última sorpresa' }).click()
  await openGift(page)
  await page.getByRole('button', { name: 'Cerrar nuestra aventura' }).click()
  await expect(page.getByRole('heading', { name: 'Lo que vivimos hoy' })).toBeVisible()

  // Regalos: 5 de 5
  await page.getByRole('link', { name: 'Regalos' }).click()
  await expect(page.getByText('Has recibido 5 de 5 regalos.')).toBeVisible()

  // La otra pestaña ve el final sin recargar
  await admin.getByRole('link', { name: 'Regalos' }).click()
  await expect(admin.getByText(/Orden real de entrega: .+→.+→.+→.+→/)).toBeVisible()

  // Recarga directa de rutas profundas
  await page.goto('/cumpleanera/final')
  await expect(page.getByRole('heading', { name: 'Los recuerdos de nuestro día' })).toBeVisible()
})

test('subida de foto en modo demo aparece en el álbum', async ({ page }) => {
  await page.goto('/cumpleanera')
  await page.getByRole('button', { name: 'Comenzar nuestra aventura' }).click()
  await page.getByRole('button', { name: 'Continuar' }).click()
  // 1×1 JPEG
  const jpeg = Buffer.from(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==',
    'base64',
  )
  await page.getByTestId('gallery-input').first().setInputFiles({ name: 'flores.jpg', mimeType: 'image/jpeg', buffer: jpeg })
  await page.getByRole('button', { name: /Ahora no|Continuar|Listo/ }).first().click()
  await page.getByRole('link', { name: 'Recuerdos' }).click()
  const card = page.getByRole('button', { name: /^Ver foto:/ }).first()
  await expect(card).toBeVisible()
  // la imagen realmente carga (URL local del modo demo)
  await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  // tras recargar sigue en el álbum (persistida, no solo en memoria)
  await page.reload()
  await expect(page.getByRole('button', { name: /^Ver foto:/ }).first()).toBeVisible()
})
