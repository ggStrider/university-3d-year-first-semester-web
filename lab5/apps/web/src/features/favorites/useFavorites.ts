import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchFavorites, saveFavorite } from "../../api/queries";
import { favoriteKeys } from "../../api/queryKeys";

export function useFavorites() {
  return useQuery({ queryKey: favoriteKeys.all, queryFn: fetchFavorites });
}

export function useToggleFavorite(eventId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: favoriteKeys.all,
    mutationFn: (isFavorite: boolean) => saveFavorite(eventId, isFavorite),

    onMutate: async (isFavorite) => {
      // відповідь старого запиту не має затерти оптимістичне значення
      await queryClient.cancelQueries({ queryKey: favoriteKeys.all });

      const previous = queryClient.getQueryData<string[]>(favoriteKeys.all);

      queryClient.setQueryData<string[]>(favoriteKeys.all, (ids = []) =>
        isFavorite ? [...ids, eventId] : ids.filter((id) => id !== eventId),
      );

      return { previous };
    },

    onError: (_error, _isFavorite, context) => {
      queryClient.setQueryData(favoriteKeys.all, context?.previous);
    },

    onSettled: () => {
      // поки летять інші зірочки, перечитувати зарано
      if (queryClient.isMutating({ mutationKey: favoriteKeys.all }) === 1) {
        return queryClient.invalidateQueries({ queryKey: favoriteKeys.all });
      }
    },
  });
}
