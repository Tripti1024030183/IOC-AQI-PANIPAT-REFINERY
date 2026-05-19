import json, sys
sys.stdout.reconfigure(encoding='utf-8')
nb_path = "wohoo_model_complete_2_IOC_AQI_PanipatRefinery_ForecastingModel_agaiinnn.ipynb"
with open(nb_path, 'r', encoding='utf-8') as f:
    nb = json.load(f)
cells = nb['cells']

# Get SHAP cell (36), Feature Eng (19,21), Forecast/30day (27), Metrics collect (38), Ablation (40)
key_cells = [19, 21, 36, 38]
for i in key_cells:
    c = cells[i]
    print(f"\n{'='*60}")
    print(f"CELL [{i}] type={c['cell_type']}")
    print("SOURCE (first 1000):")
    print(''.join(c['source'])[:1000])
    print("OUTPUTS:")
    for o in c.get('outputs', []):
        ot = o.get('output_type','')
        if ot in ('stream','execute_result','display_data'):
            txt = ''.join(o.get('text','') or o.get('data',{}).get('text/plain',''))
            print(txt[:2000])
