import { GalleryManager } from './modules/galleryManager.js';
import { resolveAssetPath } from './config.js';
import { injectInkDefs } from './modules/inkDefs.js';
import { ThemeManager } from './modules/theme.js';
import { setCurrentYear } from './modules/currentYear.js';

class ProjectDetailsPage {
    constructor() {
        this.projectData = null;
        this.galleryManager = null;
        
        this.init();
    }

    async init() {
        await this.loadProjectData();

        if (this.projectData) {
            this.renderProjectDetails();
        } else {
            this.showError();
        }
    }

    async loadProjectData() {
        const urlParams = new URLSearchParams(window.location.search);
        const projectId = urlParams.get('id');

        // Use the copy saved by the card click, unless the URL asks for a different project
        const storedData = localStorage.getItem('currentProject');
        if (storedData) {
            try {
                const stored = JSON.parse(storedData);
                if (!projectId || stored.id === projectId) {
                    this.projectData = stored;
                    return;
                }
            } catch (e) {
            }
        }
        
        if (projectId) {
            this.projectData = await this.loadFromProjectsJson(projectId);
        }
    }

    async loadFromProjectsJson(projectId) {
        try {
            const response = await fetch('data/projects.json');
            if (!response.ok) return null;
            const data = await response.json();

            for (const category in data.projects) {
                const project = data.projects[category].find(p => p.id === projectId);
                if (project) return project;
            }
        } catch (error) {
            /* fall through to the error state */
        }
        return null;
    }

    renderProjectDetails() {
        if (!this.projectData) return;

        document.title = `${this.projectData.title} - Seshavaraaj Y`;
        document.getElementById('project-title').textContent = this.projectData.title;
        
        document.getElementById('project-description').textContent = this.projectData.description;
        
        const images = this.projectData.images || [];
        if (this.projectData.thumbnail) {
            images.unshift(this.projectData.thumbnail);
        }
        
        this.preloadCriticalImages(images);
        
        if (images.length > 0) {
            this.setupGallery(images);
        } else {
            document.getElementById('gallery-section').style.display = 'none';
        }
        
        const visitButton = document.getElementById('visit-button');
        if (this.projectData.link) {
            visitButton.addEventListener('click', () => {
                window.open(this.projectData.link, '_blank');
            });
        } else {
            visitButton.style.display = 'none';
        }
    }

    setupGallery(images) {
        const mainImage = document.getElementById('main-image');
        const thumbnailsContainer = document.getElementById('thumbnails-container');
        
        this.galleryManager = new GalleryManager({
            mainImageElement: mainImage,
            thumbnailsContainer: images.length > 1 ? thumbnailsContainer : null,
            images: images,
            projectTitle: this.projectData.title
        });
        
        this.galleryManager.initialize();
        
        if (images.length <= 1) {
            thumbnailsContainer.style.display = 'none';
        }
    }

    preloadCriticalImages(images) {
        const head = document.head;
        const preloadCount = Math.min(images.length, 2);
        for (let i = 0; i < preloadCount; i++) {
            const href = resolveAssetPath(images[i]);
            if (!href) continue;
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'image';
            link.href = href;
            head.appendChild(link);
        }
    }

    showError() {
        document.getElementById('project-title').textContent = 'Project Not Found';
        document.getElementById('project-description').textContent = 'The requested project could not be found. Please return to the main page.';
        document.getElementById('gallery-section').style.display = 'none';
        document.getElementById('visit-button').style.display = 'none';
    }
}

function start() {
    injectInkDefs();
    setCurrentYear();
    new ThemeManager().initialize();
    new ProjectDetailsPage();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
} else {
    start();
}
