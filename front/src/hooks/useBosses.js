import { useQuery } from '@tanstack/react-query';
import api from '../api/api.js';

/**
 * Hook para gestionar el catálogo de bosses.
 * El endpoint `/bosses` es público (solo lectura).
 */
export const useBosses = () => {
    const { data: bosses, isLoading, error } = useQuery({
        queryKey: ['bosses'],
        queryFn: async () => {
            const { data } = await api.get('/bosses');
            return data;
        },
        staleTime: 300000,
    });

    return {
        bosses,
        isLoading,
        error,
    };
};
