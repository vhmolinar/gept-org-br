import { test, expect } from '@playwright/test';

test.describe('Gerenciador de Campanhas e Pop-up/Banner', () => {

  test('não deve exibir as campanhas desativadas do EFAS na Home Page', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Pop-up e banner do EFAS estão desativados no campaigns.json
    await expect(page.locator('#promo-popup')).toBeHidden();
    await expect(page.locator('#campaign-banner')).toBeHidden();

    // O EFAS não deve mais ocupar o carrossel da Home Page
    await expect(page.getByTestId('efas-carousel-slide')).toHaveCount(0);

    // A primeira posição do carrossel passa a ser a campanha de cursos
    const firstSlide = page.locator('.carousel-slide').first();
    await expect(firstSlide).toHaveClass(/opacity-100/);
    await expect(firstSlide).toContainText('Conheça o Espiritismo');
  });

  test('não deve exibir o pop-up quando a campanha estiver expirada', async ({ page }) => {
    // Intercepta a requisição do arquivo de campanhas e simula uma campanha expirada
    await page.route('**/data/campaigns.json', async route => {
      await route.fulfill({
        contentType: 'application/json',
        json: {
          campaigns: [
            {
              id: 'campanha-expirada-teste',
              title: 'Campanha Expirada',
              active: true,
              type: 'popup',
              startDate: '2025-01-01T00:00:00-03:00',
              expirationDate: '2025-01-31T23:59:59-03:00',
              targetPages: ['/'],
              content: {}
            }
          ]
        }
      });
    });

    await page.goto('/');

    // Pop-up não deve estar visível
    const popup = page.locator('#promo-popup');
    await expect(popup).toBeHidden();
  });

  test('deve exibir o banner de topo quando houver uma campanha tipo banner ativa', async ({ page }) => {
    // Intercepta e simula uma campanha tipo banner ativa
    await page.route('**/data/campaigns.json', async route => {
      await route.fulfill({
        contentType: 'application/json',
        json: {
          campaigns: [
            {
              id: 'banner-teste',
              title: 'Banner Teste',
              active: true,
              type: 'banner',
              startDate: '2026-01-01T00:00:00-03:00',
              expirationDate: '2026-12-31T23:59:59-03:00',
              targetPages: ['all'],
              content: {
                text: 'Banner de Teste Automatizado Ativo!',
                ctaText: 'Confira',
                ctaLink: '/cursos-espiritismo'
              }
            }
          ]
        }
      });
    });

    await page.goto('/');

    // Verifica que o banner está visível e contém a mensagem esperada
    const banner = page.locator('#campaign-banner');
    await expect(banner).toBeVisible();
    await expect(page.locator('#campaign-banner-text')).toContainText('Banner de Teste Automatizado Ativo!');

    // Fecha o banner e valida ocultação
    await page.click('#campaign-banner-close');
    await expect(banner).toBeHidden();
  });

});
