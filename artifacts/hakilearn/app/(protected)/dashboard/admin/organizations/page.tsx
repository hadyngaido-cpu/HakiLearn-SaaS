import { createClient } from '@/lib/supabase/server'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default async function OrganizationsPage() {
  const supabase = await createClient()
  const { data: orgs } = await supabase
    .from('organizations')
    .select('id, name, slug, is_active, created_at')
    .order('created_at', { ascending: false })

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#1C1E21]">Organizations</h1>
          <p className="mt-1 text-sm text-[#65676B]">{orgs?.length ?? 0} total</p>
        </div>
      </div>
      <Card className="mt-6">
        <CardContent>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E4E6EB]">
                <th className="pb-3 text-left font-medium text-[#65676B]">Name</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Slug</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Status</th>
                <th className="pb-3 text-left font-medium text-[#65676B]">Created</th>
              </tr>
            </thead>
            <tbody>
              {orgs?.map((org) => (
                <tr key={org.id} className="border-b border-[#E4E6EB] last:border-0">
                  <td className="py-3 font-medium text-[#1C1E21]">{org.name}</td>
                  <td className="py-3 text-[#65676B]">{org.slug}</td>
                  <td className="py-3">
                    <Badge variant={org.is_active ? 'active' : 'inactive'}>
                      {org.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="py-3 text-[#65676B]">
                    {new Date(org.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
