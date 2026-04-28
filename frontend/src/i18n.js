import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  fr: {
    translation: {
      // Navigation
      nav: {
        home:           'Accueil',
        demandes:       'Demandes',
        offres:         'Offres de formation',
        marche:         'Marché du travail',
        potentialites:  'Potentialités',
        localites:      'Localités',
        admin:          'Administration',
      },
      // KPIs
      kpi: {
        total_demandes:     'Total demandes',
        total_offres:       'Total offres',
        total_etablissements: 'Établissements',
        total_communes:     'Communes couvertes',
        taux_neet_moyen:    'Taux NEET moyen',
        taux_emploi_moyen:  'Taux emploi moyen',
      },
      // Commun
      common: {
        loading:      'Chargement...',
        error:        'Une erreur est survenue',
        retry:        'Réessayer',
        search:       'Rechercher...',
        filter:       'Filtrer',
        reset:        'Réinitialiser',
        export_pdf:   'Exporter PDF',
        export_excel: 'Exporter Excel',
        all:          'Tous',
        region:       'Région',
        departement:  'Département',
        commune:      'Commune',
        domaine:      'Domaine',
        filiere:      'Filière',
        genre:        'Genre',
        annee:        'Année',
        homme:        'Homme',
        femme:        'Femme',
        total:        'Total',
        voir_plus:    'Voir plus',
        fermer:       'Fermer',
        no_data:      'Aucune donnée disponible',
      },
      // Auth
      auth: {
        login:          'Se connecter',
        logout:         'Déconnexion',
        email:          'Adresse email',
        password:       'Mot de passe',
        welcome:        'Bienvenue',
        platform_desc:  'Plateforme décisionnelle du 3FPT Sénégal',
        login_error:    'Email ou mot de passe incorrect',
        session_expired:'Session expirée, veuillez vous reconnecter',
      },
      // Pages
      pages: {
        home_title:       'Tableau de bord',
        home_subtitle:    'Vue d\'ensemble de la formation professionnelle au Sénégal',
        demandes_title:   'Analyse des demandes de formation',
        offres_title:     'Offres de formation disponibles',
        marche_title:     'Marché du travail',
        potentialites_title: 'Potentialités économiques',
      },
    },
  },
  en: {
    translation: {
      nav: {
        home:           'Home',
        demandes:       'Training Requests',
        offres:         'Training Offers',
        marche:         'Labour Market',
        potentialites:  'Economic Potential',
        localites:      'Localities',
        admin:          'Administration',
      },
      kpi: {
        total_demandes:       'Total requests',
        total_offres:         'Total offers',
        total_etablissements: 'Institutions',
        total_communes:       'Communes covered',
        taux_neet_moyen:      'Average NEET rate',
        taux_emploi_moyen:    'Average employment rate',
      },
      common: {
        loading:      'Loading...',
        error:        'An error occurred',
        retry:        'Retry',
        search:       'Search...',
        filter:       'Filter',
        reset:        'Reset',
        export_pdf:   'Export PDF',
        export_excel: 'Export Excel',
        all:          'All',
        region:       'Region',
        departement:  'Department',
        commune:      'Commune',
        domaine:      'Domain',
        filiere:      'Field',
        genre:        'Gender',
        annee:        'Year',
        homme:        'Male',
        femme:        'Female',
        total:        'Total',
        voir_plus:    'See more',
        fermer:       'Close',
        no_data:      'No data available',
      },
      auth: {
        login:          'Sign in',
        logout:         'Sign out',
        email:          'Email address',
        password:       'Password',
        welcome:        'Welcome',
        platform_desc:  '3FPT Senegal Decision Platform',
        login_error:    'Incorrect email or password',
        session_expired:'Session expired, please sign in again',
      },
      pages: {
        home_title:          'Dashboard',
        home_subtitle:       'Overview of vocational training in Senegal',
        demandes_title:      'Training Requests Analysis',
        offres_title:        'Available Training Offers',
        marche_title:        'Labour Market',
        potentialites_title: 'Economic Potential',
      },
    },
  },
}

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng:              localStorage.getItem('lang') || 'fr',
    fallbackLng:      'fr',
    interpolation:    { escapeValue: false },
  })

export default i18n
