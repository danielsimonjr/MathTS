---
'@danielsimonjr/mathts-functions': minor
---

Add continuous- and discrete-time LTI control system models (`TransferFunctionModel`, `StateSpaceModel`, `ZerosPolesGainModel` / `ZerosPolesGain`, `tf`, `ss`, `zpk`, `lti`, `dlti`), conversions (`abcdNormalize` / `abcd_normalize`, `ss2zpk`, `zpk2ss`), block-diagram interconnections (`seriesConnect`, `systemsModelSeriesConnect`, `parallel`, `feedback`, `systemsModelFeedbackConnect`, `connect`), analysis and norms (`ctrb`, `controllabilityMatrix`, `obsv`, `observabilityMatrix`, `pole`, `zero`, `dcgain`, `damp`, `h2Norm`, `hinfNorm`, `ltiNorm`), frequency responses and stability margins (`freqs`, `freqresp`, `dfreqresp`, `bode`, `dbode`, `allmargin`, `margin`), time-domain simulation and metrics (`step`, `dstep`, `impulse`, `dimpulse`, `initial`, `lsim`, `dlsim`, `stateResponse`, `stepinfo`, `lsiminfo`), and controller/estimator design (`lqr`, `dlqr`, `placePoles` / `place_poles`, `place`, `stateFeedbackGains`, `kalmanEstimator`) (#1665).
