import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { MapVisit } from './cafePoints'

/** Every visit with a location, plus how many have none (under 'visits', so saving one refreshes it). */
export function useMapVisits() {
  return useQuery({
    queryKey: ['visits', 'map'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cafe_visit_summary')
        .select('id, cafe_id, cafe_name, cafe_city, drink, photo_path, visited_at, rating, latitude, longitude')
        .order('visited_at', { ascending: false })
      if (error) throw error
      const located: MapVisit[] = []
      let withoutLocation = 0
      for (const v of data) {
        if (v.latitude === null || v.longitude === null) {
          withoutLocation++
          continue
        }
        located.push({
          id: v.id!,
          cafeId: v.cafe_id!,
          cafeName: v.cafe_name ?? '',
          cafeCity: v.cafe_city,
          drink: v.drink,
          photoPath: v.photo_path!,
          visitedAt: v.visited_at!,
          rating: v.rating,
          latitude: v.latitude,
          longitude: v.longitude,
        })
      }
      return { visits: located, withoutLocation }
    },
  })
}
