import { Still } from 'remotion'
import { Frame } from './shaft/Frame'
import type { LookId, Shot } from './shaft/looks'

const looks: LookId[] = ['A', 'B', 'C']
const shots: Shot[] = ['hook', 'portrait']

export const RemotionRoot = () => (
  <>
    {looks.flatMap(look =>
      shots.map(shot => (
        <Still key={`${look}-${shot}`} id={`${look}-${shot}`} component={Frame} width={1080} height={1920} defaultProps={{ look, shot }} />
      )),
    )}
  </>
)
