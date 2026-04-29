import { environment } from '../../environments/environment.spring';

/**
 * URL de base de l'API backend.
 *
 * Les environnements Angular décident de la cible :
 * - node   -> proxy vers localhost:3000
 * - spring -> proxy vers localhost:8081
 * - prod   -> API publique
 */
export const API_URL = environment.apiUrl;
