import DetectResults from './DetectResults.jsx'
import OcrResults from './OcrResults.jsx'
import SegmentResults from './SegmentResults.jsx'
import SceneResults from './SceneResults.jsx'
import { RawJson } from './common.jsx'

const VIEWS = { detect: DetectResults, ocr: OcrResults, segment: SegmentResults, scene: SceneResults }

export default function ResultPanel({ response }) {
  const View = VIEWS[response.task]
  return (
    <div className="results">
      <p className="meta mono">
        {(response.inference_ms / 1000).toFixed(2)} s · {response.image.width}×{response.image.height} · on-device
      </p>
      {View && <View result={response.result || {}} />}
      <RawJson data={response.result} />
    </div>
  )
}
