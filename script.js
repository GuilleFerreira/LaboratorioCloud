// Configuración de las Azure Functions
// TODO: Actualizar estas URLs cuando crees las Function Apps
// Formato: https://tu-function-app-name.azurewebsites.net
const AZURE_FUNCTIONS_BASE_URL = 'https://your-function-app.azurewebsites.net';
const GET_NEWS_ENDPOINT = `${AZURE_FUNCTIONS_BASE_URL}/api/GetNews`;
const LOG_ACCESS_ENDPOINT = `${AZURE_FUNCTIONS_BASE_URL}/api/LogAccess`;

// Referencias a elementos del DOM
const loadNewsBtn = document.getElementById('loadNewsBtn');
const newsContainer = document.getElementById('newsContainer');
const loadingDiv = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');

// Event listener para el botón de cargar noticias
loadNewsBtn.addEventListener('click', loadNews);

/**
 * Función principal para cargar noticias
 */
async function loadNews() {
    try {
        showLoading(true);
        hideError();
        
        // Llamar a la función Azure para obtener noticias
        const news = await fetchNews();
        
        // Mostrar las noticias en el DOM
        displayNews(news);
        
        // Registrar el acceso en Azure Table Storage
        await logAccess();
        
    } catch (error) {
        console.error('Error al cargar noticias:', error);
        showError('Error al cargar las noticias. Por favor, inténtalo de nuevo.');
    } finally {
        showLoading(false);
    }
}

/**
 * Llama a la Azure Function para obtener noticias de NewsAPI
 */
async function fetchNews() {
    const response = await fetch(GET_NEWS_ENDPOINT, {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json'
        }
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.articles || data; // Adaptarse a diferentes formatos de respuesta
}

/**
 * Registra el acceso en Azure Table Storage
 */
async function logAccess() {
    const accessData = {
        timestamp: new Date().toISOString(),
        operationId: generateOperationId(),
        action: 'load_news'
    };

    try {
        const response = await fetch(LOG_ACCESS_ENDPOINT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(accessData)
        });

        if (!response.ok) {
            console.warn('No se pudo registrar el acceso:', response.status);
        }
    } catch (error) {
        console.warn('Error al registrar acceso:', error);
        // No mostramos error al usuario para esto ya que no es crítico
    }
}

/**
 * Muestra las noticias en el contenedor
 */
function displayNews(articles) {
    if (!articles || articles.length === 0) {
        newsContainer.innerHTML = `
            <div class="no-news">
                <h2>No hay noticias disponibles</h2>
                <p>No se encontraron noticias en este momento.</p>
            </div>
        `;
        return;
    }

    const newsHTML = articles.map(article => `
        <article class="news-item">
            <div class="news-content">
                <h3 class="news-title">
                    ${article.url ? 
                        `<a href="${article.url}" target="_blank" rel="noopener noreferrer">${article.title}</a>` : 
                        article.title
                    }
                </h3>
                <p class="news-description">${article.description || 'Sin descripción disponible'}</p>
                <div class="news-meta">
                    <span class="news-source">${article.source?.name || 'Fuente desconocida'}</span>
                    <span class="news-date">${formatDate(article.publishedAt)}</span>
                </div>
            </div>
            ${article.urlToImage ? `<img src="${article.urlToImage}" alt="${article.title}" class="news-image">` : ''}
        </article>
    `).join('');

    newsContainer.innerHTML = `
        <h2>📰 Últimas Noticias</h2>
        <div class="news-list">
            ${newsHTML}
        </div>
    `;
}

/**
 * Genera un ID único para la operación
 */
function generateOperationId() {
    return 'op_' + Date.now() + '_' + Math.random().toString(36).substring(2, 11);
}

/**
 * Formatea la fecha para mostrar
 */
function formatDate(dateString) {
    if (!dateString) return 'Fecha desconocida';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    
    if (diffHours < 1) {
        return 'Hace menos de una hora';
    } else if (diffHours < 24) {
        return `Hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
    } else {
        return date.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }
}

/**
 * Muestra/oculta el indicador de carga
 */
function showLoading(show) {
    loadingDiv.style.display = show ? 'block' : 'none';
    loadNewsBtn.disabled = show;
}

/**
 * Muestra un mensaje de error
 */
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.style.display = 'block';
}

/**
 * Oculta el mensaje de error
 */
function hideError() {
    errorMessage.style.display = 'none';
}

// INSTRUCCIONES PARA EL PASO 2:
// 1. Crear Azure Function App
// 2. Implementar función GetNews que consulte NewsAPI
// 3. Implementar función LogAccess que guarde en Table Storage
// 4. Actualizar AZURE_FUNCTIONS_BASE_URL arriba con tu URL real
loadNewsBtn.addEventListener('click', loadNews);