import { useQuery } from '@tanstack/react-query'
import api from '../services/api'

// ── Helpers ──────────────────────────────────────────────────────────
const fetcher = (url, params = {}) =>
  api.get(url, { params }).then((r) => r.data)

// ── Localités ────────────────────────────────────────────────────────
export const useRegions = () =>
  useQuery({ queryKey: ['regions'], queryFn: () => fetcher('/regions/?page_size=100') })

export const useDepartements = (regionId) =>
  useQuery({
    queryKey: ['departements', regionId],
    queryFn:  () => fetcher('/departements/', regionId ? { region: regionId } : {}),
  })

export const useCommunes = (departementId) =>
  useQuery({
    queryKey: ['communes', departementId],
    queryFn:  () => fetcher('/communes/', departementId ? { departement: departementId } : {}),
    enabled:  !!departementId,
  })

// ── Domaines ─────────────────────────────────────────────────────────
export const useDomaines = () =>
  useQuery({ queryKey: ['domaines'], queryFn: () => fetcher('/domaines/?page_size=100') })

export const useFilieres = (domaineId) =>
  useQuery({
    queryKey: ['filieres', domaineId],
    queryFn:  () => fetcher('/filieres/', domaineId ? { domaine: domaineId } : {}),
  })

// ── Demandes ─────────────────────────────────────────────────────────
export const useDemandes = (filters = {}) =>
  useQuery({
    queryKey: ['demandes', filters],
    queryFn:  () => fetcher('/demandes/', filters),
  })

export const useDemandesStats = () =>
  useQuery({
    queryKey: ['demandes-stats'],
    queryFn:  () => fetcher('/stats/demandes/'),
    staleTime: 10 * 60 * 1000,
  })

// ── Offres ────────────────────────────────────────────────────────────
export const useOffres = (filters = {}) =>
  useQuery({
    queryKey: ['offres', filters],
    queryFn:  () => fetcher('/offres/', filters),
  })

export const useEtablissements = (filters = {}) =>
  useQuery({
    queryKey: ['etablissements', filters],
    queryFn:  () => fetcher('/etablissements/', filters),
  })

// ── Marché du travail ─────────────────────────────────────────────────
export const useMarche = (filters = {}) =>
  useQuery({
    queryKey: ['marche', filters],
    queryFn:  () => fetcher('/marche/', filters),
  })

// ── Potentialités ─────────────────────────────────────────────────────
export const usePotentialites = (filters = {}) =>
  useQuery({
    queryKey: ['potentialites', filters],
    queryFn:  () => fetcher('/potentialites/', filters),
  })

// ── KPIs globaux ──────────────────────────────────────────────────────
export const useKPIs = () =>
  useQuery({
    queryKey: ['kpis'],
    queryFn:  () => fetcher('/stats/kpis/'),
    staleTime: 10 * 60 * 1000,
  })
