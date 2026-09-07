/**
 * All human-readable organ copy lives here and nowhere else.
 *
 * Render code never contains anatomy text. Editing this file changes the app's
 * content without touching a single component. Geometry, placement and colour
 * live in `src/models/registry.ts`; this file is purely editorial.
 */

export type OrganId =
  | 'brain'
  | 'eyes'
  | 'thyroid'
  | 'heart'
  | 'lungs'
  | 'liver'
  | 'stomach'
  | 'pancreas'
  | 'spleen'
  | 'kidneys'
  | 'smallIntestine'
  | 'largeIntestine'
  | 'bladder'
  | 'skeleton'
  | 'vessels'

export interface HealthSection {
  /** Short heading, e.g. "Nutrition". */
  heading: string
  /** One short paragraph. */
  body: string
}

export interface Condition {
  name: string
  description: string
}

export interface Organ {
  id: OrganId
  /** Display name, used in the list, the hover label and the panel heading. */
  name: string
  /** Body system this belongs to, shown as an eyebrow above the name. */
  system: string
  /** One-line plain-language summary. */
  summary: string
  /** 2–4 short paragraphs on the organ's role. */
  whatItDoes: string[]
  /** Nutrition / activity / habits guidance. */
  keepingItHealthy: HealthSection[]
  /**
   * General educational note about *classes* of supportive or commonly
   * prescribed treatment. Never dosages, never self-treatment instructions.
   */
  treatmentNote?: string
  commonConditions: Condition[]
  /** Symptoms that warrant seeing a clinician. */
  warningSigns: string[]
}

export const DISCLAIMER =
  'Educational content only. This is not medical advice, diagnosis or treatment. ' +
  'Consult a qualified clinician about any health concern, and seek urgent care for severe or sudden symptoms.'

export const ORGANS: Record<OrganId, Organ> = {
  brain: {
    id: 'brain',
    name: 'Brain',
    system: 'Nervous system',
    summary: 'The control centre for thought, movement, sensation and everything your body does without asking.',
    whatItDoes: [
      'The brain runs on roughly twenty watts, about the draw of a dim light bulb, and spends it interpreting signals arriving from every nerve in the body. Sight, sound, touch, balance and the position of your own limbs are all reconstructed here into the single continuous experience you think of as the present moment.',
      'Different regions specialise. The cerebral cortex handles reasoning, language and voluntary movement. The cerebellum, tucked underneath at the back, coordinates timing and balance so that movement is smooth rather than jerky. The brainstem manages the things you never decide to do, including breathing, heart rate and the sleep cycle.',
      'Memory is not filed in one place. Forming a new long-term memory involves the hippocampus, while retrieving it recruits the same sensory regions that were active when the event happened. This is why a smell can return a decade-old scene more sharply than a deliberate attempt to remember it.',
      'The brain is also plastic. Connections between neurons strengthen with use and weaken without it, throughout life. Learning a skill is physically a change in wiring, not merely a change in stored information.',
    ],
    keepingItHealthy: [
      {
        heading: 'Sleep',
        body: 'Sleep is when the brain clears metabolic waste and consolidates the day into durable memory. Consistently short or fragmented sleep degrades attention, mood and learning measurably, and chronic deprivation is associated with worse long-term cognitive outcomes.',
      },
      {
        heading: 'Nutrition',
        body: 'Diets rich in vegetables, whole grains, legumes, fish and olive oil, of the kind studied as the Mediterranean pattern, are associated with slower cognitive decline. Omega-3 fatty acids, B vitamins and adequate hydration all matter. Heavy alcohol use is directly neurotoxic.',
      },
      {
        heading: 'Activity',
        body: 'Aerobic exercise increases blood flow to the brain and is one of the few interventions consistently linked to better cognition across the lifespan. Roughly 150 minutes a week of moderate activity is the common public-health target.',
      },
      {
        heading: 'Engagement',
        body: 'Novel and effortful mental work, plus real social contact, are both associated with maintained cognitive function. Difficulty is the active ingredient. Passive routine is not.',
      },
      {
        heading: 'Protection',
        body: 'Wear a helmet where head impact is plausible. Repeated concussion has cumulative effects, and managing blood pressure, cholesterol and blood sugar in midlife measurably reduces later dementia risk.',
      },
    ],
    treatmentNote:
      'Broad classes of medicine used in neurological and psychiatric care include antidepressants, anticonvulsants for seizure disorders, dopaminergic drugs for Parkinson disease, and cholinesterase inhibitors for some dementias. Which class fits which person is a clinical judgement, not a general rule.',
    commonConditions: [
      { name: 'Stroke', description: 'Blood supply to part of the brain is blocked or bleeds, killing tissue within minutes.' },
      { name: "Alzheimer's disease", description: 'Progressive degeneration causing memory loss, disorientation and personality change.' },
      { name: 'Epilepsy', description: 'Recurrent seizures caused by bursts of abnormal electrical activity.' },
      { name: 'Migraine', description: 'A neurological disorder producing severe headache, often with light sensitivity and nausea.' },
      { name: 'Traumatic brain injury', description: 'Damage from an external impact, ranging from concussion to lasting impairment.' },
      { name: "Parkinson's disease", description: 'Loss of dopamine-producing cells, causing tremor, rigidity and slowed movement.' },
      { name: 'Multiple sclerosis', description: 'The immune system attacks the insulating sheath around nerve fibres.' },
    ],
    warningSigns: [
      'Sudden facial droop, arm weakness or slurred speech — call emergency services immediately',
      'The worst headache of your life, arriving abruptly',
      'Sudden confusion, or trouble understanding speech',
      'Sudden loss of vision, double vision or loss of balance',
      'A seizure in someone with no history of them',
      'Progressive memory loss that interferes with daily life',
      'Persistent headache that changes in pattern or wakes you from sleep',
    ],
  },

  eyes: {
    id: 'eyes',
    name: 'Eyes',
    system: 'Sensory system',
    summary: 'Optical instruments that convert light into the electrical signals your brain reads as vision.',
    whatItDoes: [
      'Light enters through the cornea, which does most of the focusing, then passes the pupil and the lens, which fine-tunes focus for distance. The image lands upside down on the retina at the back of the eye, and the brain flips it.',
      'The retina holds roughly 120 million rod cells, which handle dim light and peripheral motion, and around 6 million cone cells, concentrated in the central fovea, which handle colour and fine detail. This is why you read with the centre of your gaze and notice movement at the edge.',
      'Six small muscles move each eye, and they are among the fastest-acting muscles in the body. Reading this sentence involves several rapid jumps per second, with vision briefly suppressed during each jump so the world does not smear.',
      'The eyes also drive the circadian clock. Specialised retinal cells sensitive to blue light signal the brain about time of day, independently of image-forming vision.',
    ],
    keepingItHealthy: [
      {
        heading: 'Nutrition',
        body: 'Lutein and zeaxanthin, found in leafy greens, concentrate in the macula. Vitamin A, zinc and omega-3 fatty acids support retinal function. Severe vitamin A deficiency remains a leading cause of preventable childhood blindness worldwide.',
      },
      {
        heading: 'Screen habits',
        body: 'Sustained close focus reduces blink rate and dries the eye surface. The commonly taught pattern is to look at something roughly twenty feet away for twenty seconds every twenty minutes. Screens do not cause permanent damage, but they do cause real fatigue.',
      },
      {
        heading: 'Protection',
        body: 'Ultraviolet exposure accelerates cataract formation, so wear sunglasses that block UVA and UVB. Wear eye protection for power tools, chemicals and racquet sports.',
      },
      {
        heading: 'Screening',
        body: 'Glaucoma and diabetic retinopathy cause irreversible damage before symptoms appear. Regular dilated eye examinations are the only way to catch them early, and are especially important for anyone with diabetes, high blood pressure or a family history of glaucoma.',
      },
      {
        heading: 'Systemic health',
        body: 'The retina is the only place a clinician can see blood vessels directly. Diabetes and hypertension damage them there first, which makes eye health a window onto whole-body vascular health.',
      },
    ],
    treatmentNote:
      'Common approaches include corrective lenses, pressure-lowering eye drops for glaucoma, lubricating drops for dry eye, injected anti-VEGF agents for some retinal disease, and surgical lens replacement for cataract.',
    commonConditions: [
      { name: 'Cataract', description: 'Clouding of the lens, causing gradual blurring and glare. The leading cause of blindness globally, and surgically treatable.' },
      { name: 'Glaucoma', description: 'Optic nerve damage, usually from raised pressure inside the eye. Painless and silent until vision is already lost.' },
      { name: 'Macular degeneration', description: 'Deterioration of the central retina, blurring the middle of the visual field.' },
      { name: 'Diabetic retinopathy', description: 'Damage to retinal blood vessels from long-standing high blood sugar.' },
      { name: 'Refractive error', description: 'Near-sightedness, far-sightedness or astigmatism, where light does not focus cleanly on the retina.' },
      { name: 'Dry eye disease', description: 'Insufficient or poor-quality tears, causing grittiness, burning and fluctuating vision.' },
      { name: 'Retinal detachment', description: 'The retina peels away from the back of the eye. A surgical emergency.' },
    ],
    warningSigns: [
      'Sudden loss of vision in one or both eyes — seek care immediately',
      'A shower of new floaters, flashes of light, or a curtain across your vision',
      'Sudden eye pain with redness, halos around lights and nausea',
      'Double vision that appears abruptly',
      'Gradual loss of side vision',
      'Any eye injury involving chemicals or a high-speed particle',
    ],
  },

  thyroid: {
    id: 'thyroid',
    name: 'Thyroid',
    system: 'Endocrine system',
    summary: 'A butterfly-shaped gland in the neck that sets the metabolic pace of every cell in your body.',
    whatItDoes: [
      'The thyroid produces two hormones, thyroxine and triiodothyronine, that together determine how fast cells convert fuel into energy. Nearly every tissue has receptors for them, which is why thyroid problems produce symptoms that appear unrelated to the neck.',
      'Output is regulated by a feedback loop with the pituitary gland. When circulating thyroid hormone falls, the pituitary releases more thyroid-stimulating hormone, and the thyroid works harder. Measuring that stimulating hormone is usually the first blood test ordered.',
      'The gland requires dietary iodine to build its hormones and cannot substitute anything else. It also produces calcitonin, which plays a smaller part in regulating calcium.',
      'In children, thyroid hormone is essential for brain development and growth. Untreated congenital deficiency causes permanent impairment, which is why newborns are screened for it in most countries.',
    ],
    keepingItHealthy: [
      {
        heading: 'Iodine',
        body: 'Iodised salt, dairy, eggs, seafood and seaweed are the main sources. Both deficiency and large excess cause thyroid dysfunction, so the goal is adequacy rather than maximisation. Very high-dose iodine supplements are a common cause of trouble.',
      },
      {
        heading: 'Selenium and zinc',
        body: 'Both are needed to convert thyroid hormone into its active form. Brazil nuts, fish, eggs and legumes cover typical requirements.',
      },
      {
        heading: 'Smoking',
        body: 'Smoking is strongly associated with thyroid eye disease in Graves disease and worsens its course. Stopping is the single most effective intervention there.',
      },
      {
        heading: 'Testing',
        body: 'Symptoms of thyroid disease are vague and easily attributed to stress or age. A simple blood test settles the question, and is reasonable to request if fatigue, weight change or temperature intolerance persists.',
      },
    ],
    treatmentNote:
      'Underactive thyroid is usually managed with daily hormone replacement. Overactive thyroid may be treated with antithyroid medication, radioactive iodine or surgery, depending on cause and circumstance.',
    commonConditions: [
      { name: 'Hypothyroidism', description: 'Too little hormone. Fatigue, weight gain, cold intolerance, dry skin and low mood.' },
      { name: 'Hyperthyroidism', description: 'Too much hormone. Weight loss, rapid heartbeat, anxiety, tremor and heat intolerance.' },
      { name: "Hashimoto's thyroiditis", description: 'Autoimmune destruction of the gland, and the most common cause of hypothyroidism where iodine is sufficient.' },
      { name: 'Graves disease', description: 'Autoimmune overstimulation, often with eye bulging and a diffusely enlarged gland.' },
      { name: 'Goitre', description: 'Visible enlargement of the gland, which may occur with normal, high or low hormone levels.' },
      { name: 'Thyroid nodules', description: 'Lumps within the gland. Very common and usually benign, but assessed to rule out cancer.' },
    ],
    warningSigns: [
      'A lump in the front of the neck, especially one that grows',
      'Unexplained weight change with no change in diet or activity',
      'Persistent fatigue with cold intolerance, or persistent anxiety with heat intolerance',
      'A resting heart rate that is consistently fast or irregular',
      'Hoarseness that lasts more than a few weeks',
      'Difficulty swallowing or a sensation of pressure in the throat',
    ],
  },

  heart: {
    id: 'heart',
    name: 'Heart',
    system: 'Cardiovascular system',
    summary: 'A four-chambered muscular pump that pushes blood through roughly 100,000 kilometres of vessels.',
    whatItDoes: [
      'The heart beats around 100,000 times a day and moves close to 7,000 litres of blood in that time. It runs two circuits at once. The right side sends oxygen-poor blood to the lungs, and the left side sends freshly oxygenated blood to the rest of the body.',
      'Four one-way valves keep flow moving in a single direction. The familiar two-part heartbeat is the sound of those valves closing, not of muscle contracting.',
      'The rhythm is generated inside the heart itself, by a cluster of pacemaker cells in the right atrium. A heart removed from the body keeps beating on its own. Nerves and hormones adjust the rate but do not create it.',
      'The heart muscle cannot draw oxygen from the blood passing through its chambers. It has its own supply, the coronary arteries, running across its surface. When one of those narrows or blocks, the muscle it feeds begins to die, which is what a heart attack is.',
    ],
    keepingItHealthy: [
      {
        heading: 'Nutrition',
        body: 'Emphasise vegetables, fruit, whole grains, legumes, nuts, fish and olive oil. Reduce ultra-processed food, added sugar, refined carbohydrate and excess sodium. Sodium reduction has a direct and measurable effect on blood pressure.',
      },
      {
        heading: 'Activity',
        body: 'Around 150 minutes a week of moderate aerobic exercise, or 75 minutes of vigorous, plus two sessions of resistance training. Regular activity lowers blood pressure, improves cholesterol and improves insulin sensitivity at once.',
      },
      {
        heading: 'Numbers to know',
        body: 'Blood pressure, LDL cholesterol, blood sugar and waist circumference are the four figures that predict most cardiovascular risk. All are modifiable, and all are silent until they are not.',
      },
      {
        heading: 'Habits',
        body: 'Smoking is the single largest avoidable cause of cardiovascular disease, and risk falls sharply within a year of stopping. Keep alcohol low. Treat sleep apnoea, which strains the heart nightly.',
      },
      {
        heading: 'Stress',
        body: 'Chronic stress raises blood pressure and inflammatory markers, and drives behaviour that compounds both. Sleep, social contact and regular activity are the interventions with actual evidence behind them.',
      },
    ],
    treatmentNote:
      'Broad classes commonly prescribed in cardiovascular care include statins to manage cholesterol, antihypertensives such as ACE inhibitors and beta blockers to lower blood pressure, antiplatelet agents to reduce clot risk, and anticoagulants for certain rhythm disorders. Selection depends entirely on the individual clinical picture.',
    commonConditions: [
      { name: 'Coronary artery disease', description: 'Narrowing of the arteries feeding the heart muscle, from plaque build-up.' },
      { name: 'Myocardial infarction', description: 'A heart attack. Blood flow to part of the heart muscle stops and that tissue dies.' },
      { name: 'Heart failure', description: 'The heart cannot pump enough blood to meet the body’s needs, causing breathlessness and swelling.' },
      { name: 'Atrial fibrillation', description: 'A chaotic, irregular rhythm in the upper chambers that raises stroke risk substantially.' },
      { name: 'Hypertension', description: 'Persistently raised blood pressure, which damages arteries, heart, kidneys and eyes over years.' },
      { name: 'Valve disease', description: 'A valve narrows or leaks, forcing the heart to work harder to move the same volume.' },
      { name: 'Cardiomyopathy', description: 'Disease of the heart muscle itself, which may be inherited or acquired.' },
    ],
    warningSigns: [
      'Chest pain, pressure or tightness, especially with exertion — call emergency services',
      'Pain spreading to the arm, jaw, neck or back',
      'Sudden breathlessness, cold sweat, nausea or light-headedness',
      'Fainting, or near-fainting, with no clear cause',
      'A racing, pounding or irregular heartbeat that persists',
      'Swelling in the ankles or legs, or breathlessness when lying flat',
      'Reduced exercise tolerance that develops over weeks',
    ],
  },

  lungs: {
    id: 'lungs',
    name: 'Lungs',
    system: 'Respiratory system',
    summary: 'Paired gas-exchange organs that load blood with oxygen and unload carbon dioxide, about 20,000 times a day.',
    whatItDoes: [
      'Air travels down the trachea, branches through around 23 generations of progressively smaller tubes, and ends in roughly 300 million alveoli. Unfolded, their combined surface area would cover most of a tennis court, all packed inside the chest.',
      'Gas exchange is passive. Oxygen crosses into the blood and carbon dioxide crosses out, driven only by difference in concentration across a membrane less than a micron thick.',
      'Breathing is powered mainly by the diaphragm, a dome of muscle beneath the lungs. It contracts and flattens, lowering pressure in the chest so air is pulled in. The lungs themselves have no muscle and cannot inflate on their own.',
      'The airways clear themselves continuously. A layer of mucus traps particles and microbes, and millions of hair-like cilia sweep it upward to be swallowed. Smoking paralyses and then destroys those cilia, which is why the cough of a long-term smoker is productive.',
    ],
    keepingItHealthy: [
      {
        heading: 'Do not smoke',
        body: 'Nothing else on this list comes close in effect size. Tobacco smoke and vaping aerosols damage airways and alveoli directly. Lung function improves measurably within months of stopping, at any age.',
      },
      {
        heading: 'Air quality',
        body: 'Fine particulate pollution is a leading environmental cause of respiratory and cardiovascular disease. Ventilate indoor spaces, filter air where outdoor pollution is high, avoid unvented combustion indoors, and test for radon, which is the second leading cause of lung cancer.',
      },
      {
        heading: 'Activity',
        body: 'Aerobic exercise does not increase lung capacity, which is largely fixed, but it improves how efficiently the body uses the oxygen delivered. Breathlessness on exertion improves with training.',
      },
      {
        heading: 'Infection prevention',
        body: 'Influenza, COVID-19 and pneumococcal vaccination substantially reduce serious lung infection, particularly for older adults and anyone with existing lung disease.',
      },
      {
        heading: 'Occupational exposure',
        body: 'Silica, asbestos, coal dust, wood dust and many industrial fumes cause irreversible lung disease. Use the correct respirator, not a dust mask, where these are present.',
      },
    ],
    treatmentNote:
      'Common classes in respiratory care include bronchodilators to open airways, inhaled corticosteroids to reduce airway inflammation, and supplemental oxygen in advanced disease. Pulmonary rehabilitation is a structured exercise and education programme with strong evidence in chronic lung disease.',
    commonConditions: [
      { name: 'Asthma', description: 'Reversible airway narrowing and inflammation, causing wheeze, cough and breathlessness.' },
      { name: 'COPD', description: 'Chronic obstructive pulmonary disease. Largely irreversible airflow limitation, usually from smoking.' },
      { name: 'Pneumonia', description: 'Infection filling the alveoli with fluid, impairing gas exchange.' },
      { name: 'Lung cancer', description: 'Malignant growth in lung tissue. Often silent until advanced.' },
      { name: 'Pulmonary embolism', description: 'A clot lodges in a lung artery, blocking blood flow. A medical emergency.' },
      { name: 'Pulmonary fibrosis', description: 'Progressive scarring that stiffens the lungs and reduces gas exchange.' },
      { name: 'Sleep apnoea', description: 'Repeated airway collapse during sleep, causing fragmented sleep and daytime fatigue.' },
    ],
    warningSigns: [
      'Sudden severe breathlessness or chest pain when breathing in — seek emergency care',
      'Coughing up blood',
      'A cough lasting more than three weeks',
      'Wheezing, or breathlessness that is getting worse over weeks',
      'Blue tinge to the lips or fingertips',
      'Unexplained weight loss with a persistent cough',
      'Recurrent chest infections',
    ],
  },

  liver: {
    id: 'liver',
    name: 'Liver',
    system: 'Digestive system',
    summary: 'The body’s chemical plant, performing more than 500 distinct jobs, from detoxification to protein manufacture.',
    whatItDoes: [
      'The liver is the largest internal organ, weighing around 1.5 kilograms. Everything absorbed from the intestine passes through it before reaching the rest of the body, which makes it the first line of chemical defence.',
      'It processes drugs, alcohol and metabolic waste into forms that can be excreted. It also builds most of the proteins circulating in blood, including albumin and nearly all clotting factors. Severe liver disease therefore causes both fluid retention and bleeding problems.',
      'It manages fuel supply. After a meal it stores glucose as glycogen, and between meals it releases it back, keeping blood sugar steady. It also produces bile, which the gallbladder concentrates and releases to emulsify dietary fat.',
      'The liver is the only internal organ capable of substantial regeneration. A healthy donor can give away most of their liver and regrow functional tissue within months. That capacity is lost once scarring becomes established.',
    ],
    keepingItHealthy: [
      {
        heading: 'Alcohol',
        body: 'Alcohol is metabolised almost entirely by the liver and damages it in a dose-dependent way. There is no threshold known to be entirely without risk, and sustained heavy use progresses from fat accumulation to inflammation to irreversible scarring.',
      },
      {
        heading: 'Weight and diet',
        body: 'Fatty liver disease unrelated to alcohol is now the most common liver disease worldwide, driven by excess calories, refined carbohydrate and fructose. Modest weight loss, on the order of seven to ten percent of body weight, can reverse it.',
      },
      {
        heading: 'Medication care',
        body: 'Paracetamol overdose is a leading cause of acute liver failure, and the margin is narrower than most people assume, particularly alongside alcohol. Many herbal and bodybuilding supplements are also hepatotoxic. Check total doses across combination products.',
      },
      {
        heading: 'Vaccination and screening',
        body: 'Hepatitis A and B are vaccine-preventable. Hepatitis C is curable with modern antiviral courses but often silent for decades, so testing matters more than symptoms.',
      },
      {
        heading: 'Coffee',
        body: 'Regular coffee consumption is consistently associated with lower rates of liver fibrosis and liver cancer in large studies. It is one of the few dietary associations that has held up repeatedly.',
      },
    ],
    treatmentNote:
      'Approaches vary entirely by cause, and include direct-acting antivirals that cure hepatitis C, antiviral suppression for hepatitis B, structured weight management for fatty liver disease, and transplantation in end-stage failure.',
    commonConditions: [
      { name: 'Fatty liver disease', description: 'Fat accumulation in liver cells, often without symptoms, which can progress to inflammation.' },
      { name: 'Hepatitis', description: 'Liver inflammation from viral infection, alcohol, medication or autoimmune attack.' },
      { name: 'Cirrhosis', description: 'Advanced, irreversible scarring that replaces working tissue and impairs function.' },
      { name: 'Gallstones', description: 'Hardened deposits in the gallbladder that can block bile flow and cause severe pain.' },
      { name: 'Liver cancer', description: 'Malignancy arising in liver tissue, usually on a background of cirrhosis.' },
      { name: 'Haemochromatosis', description: 'An inherited disorder causing iron to accumulate and damage the liver and other organs.' },
    ],
    warningSigns: [
      'Yellowing of the skin or the whites of the eyes',
      'Dark urine with pale stools',
      'Persistent pain or swelling in the upper right abdomen',
      'Abdominal swelling with leg oedema',
      'Bruising or bleeding much more easily than usual',
      'Persistent itching without a rash',
      'Confusion or unusual drowsiness in someone with known liver disease — seek urgent care',
    ],
  },

  stomach: {
    id: 'stomach',
    name: 'Stomach',
    system: 'Digestive system',
    summary: 'A muscular, acid-filled reservoir that breaks food into a slurry the intestine can absorb.',
    whatItDoes: [
      'The stomach holds roughly a litre comfortably and can stretch to around four. It stores a meal and releases it gradually, so the small intestine receives a manageable flow rather than everything at once.',
      'It secretes hydrochloric acid strong enough to reach a pH near 1.5, alongside the enzyme pepsin, which begins protein digestion. The acid also sterilises most of what arrives, killing bacteria that would otherwise reach the intestine.',
      'Three layers of muscle churn the contents, mixing food with secretions into a liquid called chyme. This mechanical work matters as much as the chemical work.',
      'It protects itself with a thick mucus layer and a bicarbonate buffer, replacing its surface lining every few days. When that defence fails, usually through infection with Helicobacter pylori or through anti-inflammatory drugs, an ulcer forms.',
    ],
    keepingItHealthy: [
      {
        heading: 'Eating pattern',
        body: 'Smaller, slower meals reduce reflux and bloating. Eating within three hours of lying down is a common trigger for night-time reflux, as is a very large evening meal.',
      },
      {
        heading: 'Irritants',
        body: 'Alcohol, tobacco and frequent use of non-steroidal anti-inflammatory drugs all weaken the protective lining. Where such drugs are needed long term, this is worth discussing with a clinician rather than managing alone.',
      },
      {
        heading: 'Diet composition',
        body: 'Very high-salt diets and heavy consumption of processed or smoked meats are associated with higher stomach cancer risk. Fruit and vegetables are associated with lower risk.',
      },
      {
        heading: 'Infection',
        body: 'Helicobacter pylori infection is common, treatable and a major cause of ulcers and stomach cancer. Testing is straightforward where symptoms suggest it.',
      },
    ],
    treatmentNote:
      'Common classes include antacids for immediate relief, H2 blockers and proton pump inhibitors to reduce acid production, and combination antibiotic courses to eradicate Helicobacter pylori infection.',
    commonConditions: [
      { name: 'Gastro-oesophageal reflux', description: 'Acid escapes upward into the oesophagus, causing heartburn and regurgitation.' },
      { name: 'Peptic ulcer', description: 'An open sore in the stomach or duodenal lining, most often from infection or anti-inflammatory drugs.' },
      { name: 'Gastritis', description: 'Inflammation of the stomach lining, causing pain, nausea and early fullness.' },
      { name: 'Gastroparesis', description: 'Delayed emptying without obstruction, often related to diabetes or nerve damage.' },
      { name: 'Stomach cancer', description: 'Malignancy of the stomach lining, frequently silent in its early stages.' },
      { name: 'Functional dyspepsia', description: 'Persistent upper abdominal discomfort with no structural cause found.' },
    ],
    warningSigns: [
      'Vomiting blood, or material resembling coffee grounds — seek emergency care',
      'Black, tarry stools',
      'Severe or sudden abdominal pain',
      'Difficulty swallowing, or food sticking',
      'Unintentional weight loss',
      'Persistent vomiting, or new persistent indigestion after age 55',
      'Heartburn needing daily treatment for more than a few weeks',
    ],
  },

  pancreas: {
    id: 'pancreas',
    name: 'Pancreas',
    system: 'Digestive and endocrine systems',
    summary: 'A dual-purpose gland that both digests food and controls blood sugar.',
    whatItDoes: [
      'The pancreas has two largely separate jobs performed by two different cell populations sharing one organ. The bulk of its tissue produces digestive enzymes that break down fat, protein and carbohydrate in the small intestine.',
      'Scattered through that tissue are around a million clusters called islets, which release hormones straight into the blood. Beta cells make insulin, which moves glucose out of the blood into cells. Alpha cells make glucagon, which does the reverse when blood sugar falls.',
      'This pairing keeps blood glucose within a narrow band despite meals, fasting and exercise. Type 1 diabetes is the autoimmune loss of beta cells. Type 2 is a combination of cells responding poorly to insulin and the pancreas eventually failing to keep up.',
      'Its enzymes are secreted in inactive form and activated only after reaching the intestine. When they activate early, the pancreas begins digesting itself, which is acute pancreatitis and is extremely painful.',
    ],
    keepingItHealthy: [
      {
        heading: 'Alcohol',
        body: 'Heavy alcohol use is a leading cause of both acute and chronic pancreatitis. Repeated episodes cause permanent loss of function, affecting both digestion and blood sugar control.',
      },
      {
        heading: 'Blood sugar',
        body: 'Weight management, regular activity, and limiting refined carbohydrate and sugary drinks all reduce the demand placed on insulin production. Type 2 diabetes can be delayed or prevented, and sometimes put into remission, through these routes.',
      },
      {
        heading: 'Smoking',
        body: 'Smoking roughly doubles pancreatic cancer risk and is also a risk factor for chronic pancreatitis. It is the most clearly modifiable risk factor for a cancer that is otherwise hard to catch early.',
      },
      {
        heading: 'Gallstones',
        body: 'Gallstones are the other major cause of acute pancreatitis, by blocking the shared duct. Managing gallstone disease reduces that risk.',
      },
    ],
    treatmentNote:
      'Classes commonly involved include insulin and other glucose-lowering medicines such as metformin and GLP-1 receptor agonists, and pancreatic enzyme replacement where the organ no longer produces enough digestive enzyme.',
    commonConditions: [
      { name: 'Type 1 diabetes', description: 'Autoimmune destruction of insulin-producing cells, requiring lifelong insulin replacement.' },
      { name: 'Type 2 diabetes', description: 'Reduced response to insulin combined with declining production, strongly linked to weight and inactivity.' },
      { name: 'Acute pancreatitis', description: 'Sudden inflammation, usually from gallstones or alcohol, causing severe upper abdominal pain.' },
      { name: 'Chronic pancreatitis', description: 'Long-term inflammation causing permanent damage, malabsorption and pain.' },
      { name: 'Pancreatic cancer', description: 'An aggressive malignancy, often diagnosed late because early symptoms are vague.' },
      { name: 'Exocrine insufficiency', description: 'Too little digestive enzyme, causing greasy stools, bloating and weight loss.' },
    ],
    warningSigns: [
      'Severe upper abdominal pain radiating to the back, often with vomiting — seek urgent care',
      'Painless yellowing of the skin or eyes',
      'Unexplained weight loss with greasy, floating, foul-smelling stools',
      'New diabetes appearing in an older adult with weight loss',
      'Excessive thirst, frequent urination and unexplained fatigue',
      'Persistent upper abdominal pain that worsens after eating',
    ],
  },

  spleen: {
    id: 'spleen',
    name: 'Spleen',
    system: 'Lymphatic and immune systems',
    summary: 'A blood filter and immune outpost sitting behind the stomach on the left side.',
    whatItDoes: [
      'The spleen filters the entire blood volume repeatedly, removing red blood cells that have reached the end of their roughly 120-day lifespan. Iron from those cells is recovered and recycled rather than discarded.',
      'It is also a major immune organ. It holds a large population of white blood cells that screen passing blood for bacteria and produce antibodies, and it is particularly important against encapsulated bacteria such as pneumococcus.',
      'It stores a reserve of platelets and white cells, releasing them when needed, and in the fetus it produces red blood cells directly.',
      'A person can live without a spleen, and it is sometimes removed after injury, but they remain permanently more vulnerable to certain severe bacterial infections and need specific vaccination and, often, standby antibiotics.',
    ],
    keepingItHealthy: [
      {
        heading: 'Protection from injury',
        body: 'The spleen is the abdominal organ most often damaged by blunt trauma, because it is soft and richly supplied with blood. Seat belts, and appropriate protection in contact sports, are the main practical measures.',
      },
      {
        heading: 'Infection care',
        body: 'Glandular fever, caused by Epstein-Barr virus, enlarges the spleen and makes rupture possible. Avoiding contact sport for several weeks after that diagnosis is standard advice.',
      },
      {
        heading: 'Vaccination',
        body: 'Anyone without a functioning spleen needs pneumococcal, meningococcal and Haemophilus influenzae type b vaccination, plus annual influenza vaccination, and should treat any fever as urgent.',
      },
      {
        heading: 'General immune health',
        body: 'Adequate sleep, a varied diet and regular activity support immune function broadly. No food or supplement specifically strengthens the spleen, despite frequent claims.',
      },
    ],
    treatmentNote:
      'Management depends on the underlying cause of enlargement or dysfunction. Where the spleen is removed or non-functional, long-term preventive vaccination and antibiotic strategies are standard.',
    commonConditions: [
      { name: 'Splenomegaly', description: 'Enlargement, caused by infection, liver disease, blood disorders or malignancy.' },
      { name: 'Splenic rupture', description: 'Tearing after trauma, causing rapid internal bleeding. A surgical emergency.' },
      { name: 'Hypersplenism', description: 'An overactive spleen destroying too many blood cells, causing anaemia or low platelets.' },
      { name: 'Asplenia', description: 'Absent or non-functioning spleen, whether congenital, surgical or from sickle cell disease.' },
      { name: 'Splenic infarction', description: 'Loss of blood supply to part of the spleen, causing sharp left-sided pain.' },
    ],
    warningSigns: [
      'Severe left upper abdominal pain after injury, with dizziness — seek emergency care',
      'Pain in the left shoulder tip alongside abdominal pain',
      'Fullness or discomfort in the left upper abdomen, especially after small meals',
      'Frequent infections, easy bruising or unusual fatigue',
      'Any fever in someone without a functioning spleen — treat as urgent',
    ],
  },

  kidneys: {
    id: 'kidneys',
    name: 'Kidneys',
    system: 'Urinary system',
    summary: 'Paired filters that clean the blood, balance body chemistry and regulate blood pressure.',
    whatItDoes: [
      'The kidneys filter around 180 litres of fluid a day and return almost all of it. Only one to two litres leave as urine. That reclamation is where most of the work happens, and it is done by roughly a million filtering units, called nephrons, in each kidney.',
      'They remove urea and other waste, but their larger job is balance. They set the concentration of sodium, potassium, calcium and phosphate in the blood, and control acidity within extremely tight limits. Small deviations in potassium alone can stop the heart.',
      'They regulate blood pressure both by adjusting fluid volume and by releasing renin, a hormone that triggers a cascade tightening blood vessels. Kidney disease and hypertension each cause the other, which is why they usually travel together.',
      'They also produce erythropoietin, which tells bone marrow to make red blood cells, and activate vitamin D into the form the body can use. Anaemia and bone disease are therefore common in advanced kidney failure.',
    ],
    keepingItHealthy: [
      {
        heading: 'Blood pressure and blood sugar',
        body: 'Diabetes and hypertension together cause the majority of chronic kidney disease worldwide. Controlling both is the most effective protection available, and matters far more than anything dietary.',
      },
      {
        heading: 'Hydration',
        body: 'Adequate fluid intake reduces kidney stone risk substantially. Pale straw-coloured urine is a reasonable everyday indicator. Extreme intake offers no additional benefit.',
      },
      {
        heading: 'Sodium and protein',
        body: 'High salt intake raises blood pressure and stone risk. Very high protein intake increases filtration load, which matters most for people who already have reduced kidney function.',
      },
      {
        heading: 'Medication care',
        body: 'Regular use of non-steroidal anti-inflammatory drugs can reduce kidney function over time, particularly with dehydration or existing disease. Many medicines need dose adjustment when kidney function falls.',
      },
      {
        heading: 'Screening',
        body: 'Chronic kidney disease is silent until it is advanced. A blood test for creatinine and a urine test for protein detect it early, and are worth requesting for anyone with diabetes, hypertension or a family history.',
      },
    ],
    treatmentNote:
      'Common classes include ACE inhibitors and angiotensin receptor blockers, which lower blood pressure and specifically protect the kidney, SGLT2 inhibitors, which slow progression in both diabetic and non-diabetic kidney disease, and diuretics for fluid overload. Advanced failure is managed with dialysis or transplantation.',
    commonConditions: [
      { name: 'Chronic kidney disease', description: 'Gradual, usually irreversible loss of filtering capacity over months or years.' },
      { name: 'Acute kidney injury', description: 'A sudden drop in function, often from dehydration, infection or medication.' },
      { name: 'Kidney stones', description: 'Crystallised mineral deposits that can obstruct flow and cause severe colicky pain.' },
      { name: 'Urinary tract infection', description: 'Bacterial infection which, if it reaches the kidney, causes fever and flank pain.' },
      { name: 'Glomerulonephritis', description: 'Inflammation of the filtering units, often immune-mediated, causing blood and protein in urine.' },
      { name: 'Polycystic kidney disease', description: 'An inherited disorder in which cysts progressively replace working tissue.' },
    ],
    warningSigns: [
      'Severe one-sided pain in the flank radiating to the groin',
      'Blood in the urine, or persistently foamy urine',
      'Passing much less urine than usual',
      'Swelling in the ankles, feet or around the eyes',
      'Fever with back or flank pain',
      'Persistent nausea, fatigue and itching with reduced appetite',
      'Painful or burning urination that does not settle',
    ],
  },

  smallIntestine: {
    id: 'smallIntestine',
    name: 'Small intestine',
    system: 'Digestive system',
    summary: 'Around six metres of coiled tube where almost all nutrient absorption actually happens.',
    whatItDoes: [
      'Despite the name, the small intestine is by far the longer part of the gut, at roughly six metres. It is called small because it is narrow. It has three sections: the duodenum, where pancreatic enzymes and bile arrive, the jejunum, where most absorption occurs, and the ileum, which recovers bile salts and vitamin B12.',
      'Its inner surface is folded, then covered in finger-like villi, then covered again in microscopic microvilli. This triple folding multiplies the absorbing surface enormously, packing an area comparable to a studio apartment into the abdomen.',
      'Nutrients cross into the blood or lymph here. Sugars and amino acids enter the bloodstream headed for the liver, while most fats enter lymphatic vessels first, bypassing the liver on their initial route.',
      'It is also an immune organ. It holds a large share of the body’s immune tissue, because it faces the largest and most constant exposure to foreign material of anywhere in the body.',
    ],
    keepingItHealthy: [
      {
        heading: 'Fibre and variety',
        body: 'A wide range of plant foods supports a diverse gut microbiome. Diversity, rather than any single food, is what the evidence points to most consistently.',
      },
      {
        heading: 'Chewing and pace',
        body: 'Digestion begins in the mouth. Eating quickly delivers larger particles and more swallowed air, which contributes to bloating and discomfort.',
      },
      {
        heading: 'Identify real triggers',
        body: 'Coeliac disease requires strict lifelong gluten avoidance and must be tested for before removing gluten, or the test becomes unreliable. Lactose intolerance and other sensitivities are common and quite different from coeliac disease.',
      },
      {
        heading: 'Antibiotic care',
        body: 'Antibiotics disturb gut flora and can take months to recover from. Use them when they are needed and not for viral illness.',
      },
    ],
    treatmentNote:
      'Approaches depend on the condition, and include strict dietary exclusion in coeliac disease, anti-inflammatory and immune-modulating medicines in Crohn disease, and targeted antibiotic courses in bacterial overgrowth.',
    commonConditions: [
      { name: 'Coeliac disease', description: 'An immune reaction to gluten that damages the intestinal lining and impairs absorption.' },
      { name: 'Crohn disease', description: 'Chronic inflammation that can affect any part of the gut, most often the ileum.' },
      { name: 'Irritable bowel syndrome', description: 'Recurrent pain with altered bowel habit and no structural abnormality found.' },
      { name: 'Small intestinal bacterial overgrowth', description: 'Excess bacteria in the small intestine causing bloating, gas and malabsorption.' },
      { name: 'Lactose intolerance', description: 'Insufficient lactase enzyme, causing bloating and diarrhoea after dairy.' },
      { name: 'Bowel obstruction', description: 'A physical blockage preventing contents from passing. A surgical emergency.' },
    ],
    warningSigns: [
      'Severe abdominal pain with vomiting and no passage of gas or stool — seek emergency care',
      'Blood in the stool, or black tarry stools',
      'Unintentional weight loss',
      'Chronic diarrhoea lasting more than four weeks',
      'Persistent bloating with pain after eating',
      'Signs of nutrient deficiency, such as unexplained anaemia or fatigue',
    ],
  },

  largeIntestine: {
    id: 'largeIntestine',
    name: 'Large intestine',
    system: 'Digestive system',
    summary: 'The final metre and a half of gut, where water is reclaimed and the microbiome does its work.',
    whatItDoes: [
      'The large intestine receives around a litre and a half of liquid residue each day and returns most of the water to the body, producing formed stool. Failure of that step is what makes diarrhoea dehydrating.',
      'It hosts the densest microbial community in the body, numbering in the trillions. These bacteria ferment fibre that human enzymes cannot break down, producing short-chain fatty acids that feed the colon lining itself and influence inflammation and metabolism throughout the body.',
      'Gut bacteria also synthesise vitamin K and several B vitamins, and compete with pathogens for space and nutrients, which is a genuine part of infection defence.',
      'It stores stool until it can be passed, coordinating a set of reflexes and voluntary muscle control that is more precisely regulated than most people realise.',
    ],
    keepingItHealthy: [
      {
        heading: 'Fibre',
        body: 'Most people fall well short of the 25 to 30 grams a day generally recommended. Fibre from whole grains, legumes, vegetables, fruit, nuts and seeds is associated with lower colorectal cancer risk and better bowel regularity.',
      },
      {
        heading: 'Limit processed and red meat',
        body: 'Processed meat is classified as a definite human carcinogen for colorectal cancer, and red meat as a probable one. Frequency matters more than any single meal.',
      },
      {
        heading: 'Activity and weight',
        body: 'Regular physical activity reduces colorectal cancer risk independently of weight, and also improves transit time.',
      },
      {
        heading: 'Screening',
        body: 'Colorectal cancer usually develops from polyps over many years, which makes it one of the most preventable cancers. Screening from around age 45, or earlier with a family history, removes those polyps before they become malignant.',
      },
      {
        heading: 'Hydration',
        body: 'Fibre without adequate fluid can worsen constipation rather than relieve it. The two work together.',
      },
    ],
    treatmentNote:
      'Common approaches include fibre supplementation and osmotic laxatives for constipation, anti-inflammatory and immune-modulating medicines for ulcerative colitis, and endoscopic removal of polyps found at screening.',
    commonConditions: [
      { name: 'Colorectal cancer', description: 'Malignancy usually arising from a polyp, and highly preventable through screening.' },
      { name: 'Ulcerative colitis', description: 'Chronic inflammation of the colon lining, causing bloody diarrhoea and urgency.' },
      { name: 'Diverticular disease', description: 'Small pouches form in the colon wall and may become inflamed or infected.' },
      { name: 'Haemorrhoids', description: 'Swollen veins around the anus causing bleeding, itching and discomfort.' },
      { name: 'Chronic constipation', description: 'Infrequent or difficult stool passage, often related to fibre, fluid, activity or medication.' },
      { name: 'Clostridioides difficile infection', description: 'Overgrowth after antibiotics disturb normal flora, causing severe diarrhoea.' },
    ],
    warningSigns: [
      'Blood in the stool, or bleeding from the rectum',
      'A persistent change in bowel habit lasting more than three weeks',
      'Unintentional weight loss',
      'Ongoing abdominal pain, cramping or bloating',
      'A feeling that the bowel does not empty completely',
      'Iron-deficiency anaemia with no obvious cause',
      'Severe abdominal pain with fever — seek urgent care',
    ],
  },

  bladder: {
    id: 'bladder',
    name: 'Bladder',
    system: 'Urinary system',
    summary: 'A muscular reservoir that stores urine and releases it under voluntary control.',
    whatItDoes: [
      'The bladder holds roughly 400 to 600 millilitres comfortably. Its wall is folded when empty and stretches smoothly as it fills, which is why the first sensation of needing to go arrives well before capacity is reached.',
      'Stretch receptors report filling to the spinal cord and brain. The urge is generated centrally, and the brain can defer it by keeping the external sphincter closed, which is a learned skill rather than an innate one.',
      'Emptying requires two things to happen together. The detrusor muscle in the wall contracts while both sphincters relax. Coordination failure between them, rather than weakness of either, underlies many bladder problems.',
      'Its lining is specialised urothelium, an unusually impermeable barrier that prevents concentrated, acidic urine from damaging the tissue holding it.',
    ],
    keepingItHealthy: [
      {
        heading: 'Fluids',
        body: 'Adequate fluid keeps urine dilute and flushes bacteria. Deliberately restricting fluid to reduce urinary frequency concentrates urine and tends to make irritation and urgency worse.',
      },
      {
        heading: 'Do not habitually hold',
        body: 'Regularly postponing urination for long periods overstretches the bladder and can weaken emptying over time. Fully emptying, without straining, is the goal.',
      },
      {
        heading: 'Pelvic floor',
        body: 'Pelvic floor muscle training has strong evidence for stress incontinence in particular, and benefits both women and men. It requires consistency over months rather than days.',
      },
      {
        heading: 'Irritants',
        body: 'Caffeine, alcohol, artificial sweeteners and very acidic drinks worsen urgency for many people. Smoking is the leading risk factor for bladder cancer, because carcinogens concentrate in stored urine.',
      },
      {
        heading: 'Infection prevention',
        body: 'Urinating after sex, and not delaying when the urge arrives, both reduce recurrent urinary tract infection risk.',
      },
    ],
    treatmentNote:
      'Common classes include antibiotics for infection, antimuscarinic and beta-3 agonist medicines for overactive bladder, and alpha blockers where an enlarged prostate obstructs outflow. Pelvic floor physiotherapy is a first-line non-drug approach for incontinence.',
    commonConditions: [
      { name: 'Urinary tract infection', description: 'Bacterial infection causing burning, urgency and frequent small volumes.' },
      { name: 'Overactive bladder', description: 'Sudden compelling urges to urinate, sometimes with leakage, without infection.' },
      { name: 'Stress incontinence', description: 'Leakage on coughing, laughing or exertion, from weakened pelvic support.' },
      { name: 'Bladder stones', description: 'Mineral deposits forming in concentrated urine, often where emptying is incomplete.' },
      { name: 'Bladder cancer', description: 'Malignancy of the bladder lining, strongly associated with smoking. Painless blood in urine is the classic first sign.' },
      { name: 'Interstitial cystitis', description: 'Chronic bladder pain and urgency with no infection identified.' },
    ],
    warningSigns: [
      'Blood in the urine, even once and even without pain',
      'Inability to pass urine despite a strong urge — seek urgent care',
      'Burning or pain on urination that persists',
      'Fever with back or flank pain alongside urinary symptoms',
      'New incontinence, or a sudden change in bladder control',
      'Persistent pelvic pain with urgency',
    ],
  },

  skeleton: {
    id: 'skeleton',
    name: 'Skeletal frame',
    system: 'Musculoskeletal system',
    summary: 'The 206-bone framework that supports the body, protects organs and manufactures blood.',
    whatItDoes: [
      'Bone is living tissue, not inert scaffolding. It is continuously dismantled and rebuilt, with the entire adult skeleton replaced roughly every ten years. Cells called osteoclasts remove old bone and osteoblasts lay down new, and the balance between them determines bone density.',
      'The skeleton provides structure and leverage. Muscles pull on bones across joints, and the arrangement of those levers determines how much force and speed a movement produces.',
      'It protects. The skull encases the brain, the ribcage shields heart and lungs, and the vertebral column surrounds the spinal cord while still permitting movement in several planes.',
      'Bone marrow inside the larger bones produces all red blood cells, most white cells and all platelets. The skeleton is also the body’s calcium bank, releasing or storing it to keep blood levels stable, since calcium is required for nerve and muscle function.',
    ],
    keepingItHealthy: [
      {
        heading: 'Load-bearing exercise',
        body: 'Bone responds to mechanical stress by getting denser. Walking, running, jumping and resistance training all build bone. Swimming and cycling, while excellent for the heart, do relatively little for bone density.',
      },
      {
        heading: 'Calcium and vitamin D',
        body: 'Calcium supplies the material and vitamin D allows it to be absorbed. Dairy, fortified alternatives, leafy greens, tinned fish with bones and legumes are good sources. Vitamin D comes mainly from sunlight, and deficiency is common at higher latitudes.',
      },
      {
        heading: 'Protein',
        body: 'Roughly half of bone volume is protein matrix. Adequate protein intake matters for bone as well as muscle, and is frequently insufficient in older adults.',
      },
      {
        heading: 'Peak bone mass',
        body: 'Bone density peaks in the late twenties and declines thereafter. Activity and nutrition in childhood and early adulthood set the ceiling that later life draws down from.',
      },
      {
        heading: 'Avoid accelerators',
        body: 'Smoking, heavy alcohol use, prolonged corticosteroid treatment and being underweight all accelerate bone loss. Fall prevention, through balance training and vision correction, prevents the fractures that density loss makes dangerous.',
      },
    ],
    treatmentNote:
      'Classes used in bone health include calcium and vitamin D supplementation where intake is inadequate, bisphosphonates and other antiresorptive medicines to slow bone loss in osteoporosis, and anabolic agents that stimulate new bone formation in higher-risk cases.',
    commonConditions: [
      { name: 'Osteoporosis', description: 'Reduced bone density and quality, raising fracture risk. Silent until a bone breaks.' },
      { name: 'Osteoarthritis', description: 'Wear and loss of joint cartilage, causing pain, stiffness and reduced range of motion.' },
      { name: 'Rheumatoid arthritis', description: 'Autoimmune attack on joint linings, causing symmetrical swelling and damage.' },
      { name: 'Fractures', description: 'Breaks from trauma, or from minimal force where bone is weakened.' },
      { name: 'Scoliosis', description: 'Sideways curvature of the spine, most often appearing during adolescent growth.' },
      { name: 'Osteomalacia', description: 'Softening of bone from severe vitamin D deficiency, causing pain and weakness.' },
    ],
    warningSigns: [
      'A bone breaking after a minor fall or minimal force',
      'Sudden severe back pain, or loss of height over time',
      'Joint pain with swelling, warmth or redness',
      'Morning joint stiffness lasting more than an hour',
      'Bone pain that is worse at night or wakes you',
      'A joint that gives way, locks, or cannot bear weight',
    ],
  },

  vessels: {
    id: 'vessels',
    name: 'Vascular network',
    system: 'Cardiovascular system',
    summary: 'Roughly 100,000 kilometres of arteries, veins and capillaries reaching every living cell.',
    whatItDoes: [
      'Arteries carry blood away from the heart under high pressure, and have thick muscular walls that both withstand and smooth that pressure. Veins return blood at low pressure, have thinner walls, and rely on one-way valves and the squeeze of surrounding muscle to move blood upward against gravity.',
      'Between them lie the capillaries, where the actual work happens. Their walls are a single cell thick, which lets oxygen, nutrients, hormones and waste diffuse between blood and tissue. No cell in the body sits more than about 200 micrometres from one.',
      'The network is dynamic rather than fixed. Vessels constrict and dilate continuously to redirect flow, sending more blood to working muscle during exercise, to the gut after a meal, and to the skin when the body needs to shed heat.',
      'Endothelium, the single-cell lining of every vessel, is an active organ in its own right. It releases signals controlling clotting, inflammation and vessel tone. Endothelial dysfunction is the earliest measurable step in atherosclerosis, appearing long before any narrowing is visible.',
    ],
    keepingItHealthy: [
      {
        heading: 'Blood pressure',
        body: 'Sustained high pressure damages arterial walls mechanically and accelerates plaque formation. Reducing sodium, maintaining a healthy weight, exercising regularly and limiting alcohol all lower it measurably.',
      },
      {
        heading: 'Cholesterol',
        body: 'LDL particles deposited in artery walls initiate plaque. Reducing saturated fat, increasing soluble fibre and staying active all help, and the risk threshold depends on overall cardiovascular risk rather than a single number.',
      },
      {
        heading: 'Do not smoke',
        body: 'Smoking damages endothelium directly, promotes clotting and accelerates atherosclerosis throughout the body, including the legs and the brain, not only the heart.',
      },
      {
        heading: 'Movement',
        body: 'Prolonged sitting slows venous return from the legs and raises clot risk, which is the mechanism behind travel-related thrombosis. Regular movement and, where indicated, compression stockings both counter it.',
      },
      {
        heading: 'Blood sugar',
        body: 'High glucose damages both large and small vessels, which is why diabetes drives heart disease, kidney disease, retinal disease and nerve damage through one shared vascular mechanism.',
      },
    ],
    treatmentNote:
      'Common classes include statins and other lipid-lowering agents, antihypertensives, antiplatelet medicines such as aspirin in secondary prevention, and anticoagulants for established clots. Supervised exercise therapy has strong evidence in peripheral arterial disease.',
    commonConditions: [
      { name: 'Atherosclerosis', description: 'Plaque build-up narrowing and stiffening arteries throughout the body.' },
      { name: 'Deep vein thrombosis', description: 'A clot forming in a deep leg vein, which can travel to the lungs.' },
      { name: 'Peripheral arterial disease', description: 'Narrowed leg arteries causing calf pain on walking that eases with rest.' },
      { name: 'Varicose veins', description: 'Enlarged surface veins from failed valves, causing aching, swelling and visible cords.' },
      { name: 'Aneurysm', description: 'A weakened arterial wall balloons outward and may rupture, most dangerously in the aorta.' },
      { name: 'Vasculitis', description: 'Inflammation of blood vessel walls, restricting flow and damaging tissue downstream.' },
    ],
    warningSigns: [
      'Sudden severe pain, swelling, warmth or redness in one calf — seek urgent care',
      'Sudden breathlessness or chest pain after leg swelling — call emergency services',
      'A cold, pale, painful limb with no pulse — a vascular emergency',
      'Cramping calf pain that reliably appears while walking',
      'A pulsating lump in the abdomen',
      'Wounds on the feet or legs that will not heal',
      'Sudden severe tearing pain in the chest or back',
    ],
  },
}

/** Display order for the keyboard-accessible list and for tab traversal. */
export const ORGAN_ORDER: OrganId[] = [
  'brain',
  'eyes',
  'thyroid',
  'heart',
  'lungs',
  'liver',
  'stomach',
  'pancreas',
  'spleen',
  'kidneys',
  'smallIntestine',
  'largeIntestine',
  'bladder',
  'skeleton',
  'vessels',
]
