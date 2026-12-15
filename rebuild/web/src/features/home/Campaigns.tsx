import { CampaignBlock } from '../../components/campaign/CampaignBlock'
import { EmptyState, SectionHead } from '../../components/ui/SectionHead'
import type { HomeCampaign } from '../../lib/types'

type CampaignsProps =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; campaigns: HomeCampaign[] }

// With no published client campaigns the whole section (heading, text, empty state) is left out; it
// comes back by itself once one is published. While loading it shows the skeleton, so the usual case
// (campaigns present) doesn't shift anything.
export function Campaigns(props: CampaignsProps) {
  if (props.status === 'ready' && props.campaigns.length === 0) return null

  return (
    <section className="section" id="campaigns">
      <div className="container">
        <SectionHead
          title={
            <>
              In <em>campaign</em>
            </>
          }
          side="One model. One documented campaign. Wardrobe locked, accessories locked."
        />
        <CampaignsBody {...props} />
      </div>
    </section>
  )
}

function CampaignsBody(props: CampaignsProps) {
  if (props.status === 'loading') {
    return (
      <div className="cams cams-3 is-skeleton" aria-hidden="true">
        <div className="cam cam-tall" />
        <div className="cam" />
        <div className="cam" />
      </div>
    )
  }

  if (props.status === 'error') {
    return <EmptyState title="Campaigns unavailable">Campaigns couldn&rsquo;t be loaded right now. Please try again shortly.</EmptyState>
  }

  const { campaigns } = props

  return (
    <div className={`cams cams-${campaigns.length}`}>
      {campaigns.map((c, i) => (
        <CampaignBlock
          key={c.id}
          href={c.model ? `/models/${c.model.slug}${c.anchor ? `#${c.anchor}` : ''}` : '/campaigns'}
          name={c.name}
          images={c.images}
          modelName={c.model?.name}
          tall={campaigns.length === 3 && i === 0}
        />
      ))}
    </div>
  )
}
