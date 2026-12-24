import pandas as pd
import pytest

from imopt import geo, ine, scoring


def test_parse_period_variants():
    assert ine.parse_period("2019 - 4.º Trimestre").label == "2019Q4"
    assert ine.parse_period("2024T2").label == "2024Q2"
    assert ine.parse_period("Março de 2021").label == "2021-03"
    assert ine.parse_period("2015").kind == "year"
    with pytest.raises(ValueError):
        ine.parse_period("sem ano")


def test_parse_response_and_levels():
    payload = [{"IndicadorCod": "X", "Dados": {
        "2024Q1": [{"geocod": "1701106", "geodsg": "Lisboa", "valor": "4 800,5", "dim_2": "T", "dim_2_t": "Total"},
                   {"geocod": "PT", "geodsg": "Portugal", "valor": "2100.0"}],
        "2024Q2": [{"geocod": "1701106", "geodsg": "Lisboa", "valor": "x", "dim_2": "T"}]}}]
    df = ine.parse_response(payload, "X")
    lis = df[(df.geocod == "1701106") & (df.period == "2024Q1")].iloc[0]
    assert lis.value == 4800.5 and lis.dico == "1106" and lis.level == "municipality"
    assert df[df.geocod == "PT"].iloc[0].level == "national"
    assert pd.isna(df[df.period == "2024Q2"].value.iloc[0])


def test_missing_dados_raises():
    with pytest.raises(ValueError):
        ine.parse_response([{"Erro": "x"}], "X")


def test_ambiguous_dimensions_fail_loudly():
    payload = [{"Dados": {"2024": [
        {"geocod": "1701106", "valor": "1", "dim_2": "Q1"}, {"geocod": "1701106", "valor": "2", "dim_2": "Q2"}]}}]
    df = ine.parse_response(payload, "X")
    with pytest.raises(ine.AmbiguousDimensionError):
        ine.apply_dim_filters(df, None, "X")
    assert len(ine.apply_dim_filters(df, {"dim_2": "Q2"}, "X")) == 1
    with pytest.raises(KeyError):
        ine.apply_dim_filters(df, {"dim_9": "1"}, "X")


def _muni(dico, name, vals, kind_keys):
    return pd.DataFrame({"dico": dico, "geoname": name, "sort_key": kind_keys, "value": vals,
                         "period": [str(k) for k in kind_keys]})


def test_shift_key():
    assert scoring._shift_key(202601, "quarter", 4) == 202501
    assert scoring._shift_key(202602, "quarter", 3) == 202503  # 2026Q2 - 3 trimestres = 2025Q3
    assert scoring._shift_key(202600, "year", 1) == 202500
    assert scoring._shift_key(202601, "month", 1) == 202512


def test_municipal_features_growth_yield_and_ranking():
    qs = [202501, 202502, 202503, 202504, 202601]
    a = _muni("0001", "A", [100, 100, 100, 100, 110], qs)       # +10% a 1 ano
    b = _muni("0002", "B", [100, 100, 100, 100, 101], qs)       # +1%
    sales = pd.concat([a, b])
    rent = pd.concat([_muni("0001", "A", [0.4, 0.5], [202500, 202600]),   # yield = 0.5*12/110
                      _muni("0002", "B", [0.6, 0.7], [202500, 202600])])   # yield = 0.7*12/101
    f = scoring.municipal_features(sales, rent).set_index("dico")
    assert f.loc["0001", "price_growth_1y"] == pytest.approx(0.10)
    assert f.loc["0001", "gross_yield"] == pytest.approx(0.5 * 12 / 110)
    assert f.loc["0002", "gross_yield"] > f.loc["0001", "gross_yield"]
    assert f.loc["0001", "score_overall"] > f.loc["0002", "score_overall"]
    assert f.loc["0001", "band"] in {"amber", "red"}


def test_features_without_rent_still_work():
    qs = [202501, 202502, 202503, 202504, 202601]
    sales = pd.concat([_muni("0001", "A", [1, 1, 1, 1, 1.2], qs), _muni("0002", "B", [1, 1, 1, 1, 1.0], qs)])
    f = scoring.municipal_features(sales, None).set_index("dico")
    assert f.loc["0001", "score_overall"] > f.loc["0002", "score_overall"]


def test_municipal_features_income_ratio_and_graceful_absence():
    qs = [202501, 202502, 202503, 202504, 202601]
    sales = pd.concat([_muni("0001", "A", [1000, 1000, 1000, 1000, 1100], qs),
                       _muni("0002", "B", [1000, 1000, 1000, 1000, 1000], qs)])
    income = pd.concat([_muni("0001", "A", [1000.0], [202600]), _muni("0002", "B", [1100.0], [202600])])
    f = scoring.municipal_features(sales, None, income=income).set_index("dico")
    assert f.loc["0001", "income"] == pytest.approx(1000.0)
    assert f.loc["0001", "price_to_income_months"] == pytest.approx(1100 / 1000)
    assert f.loc["0002", "price_to_income_months"] == pytest.approx(1000 / 1100)
    # sem dados de rendimento, continua a funcionar (degrada com NaN, não crasha)
    f2 = scoring.municipal_features(sales, None).set_index("dico")
    assert pd.isna(f2.loc["0001", "price_to_income_months"])
    assert pd.isna(f.loc["0001", "gross_yield"])
    assert pd.isna(f.loc["0001", "rent_to_income"])  # sem renda, esforço de arrendamento não é calculável


def test_rent_to_income_needs_both_rent_and_income():
    qs = [202501, 202502, 202503, 202504, 202601]
    sales = pd.concat([_muni("0001", "A", [1000] * 5, qs), _muni("0002", "B", [1000] * 5, qs)])
    rent = pd.concat([_muni("0001", "A", [0.4, 5.0], [202500, 202600]),
                      _muni("0002", "B", [0.6, 10.0], [202500, 202600])])
    income = pd.concat([_muni("0001", "A", [1000.0], [202600]), _muni("0002", "B", [1000.0], [202600])])
    f = scoring.municipal_features(sales, rent, income=income).set_index("dico")
    assert f.loc["0001", "rent_to_income"] == pytest.approx(5.0 / 1000)
    assert f.loc["0002", "rent_to_income"] == pytest.approx(10.0 / 1000)
    # só renda, sem rendimento: continua a degradar sem crashar
    f2 = scoring.municipal_features(sales, rent).set_index("dico")
    assert pd.isna(f2.loc["0001", "rent_to_income"])


def test_demographic_context_merges_and_degrades_gracefully():
    qs = [202501, 202502, 202503, 202504, 202601]
    sales = pd.concat([_muni("0001", "A", [1000] * 5, qs), _muni("0002", "B", [1000] * 5, qs)])
    density = pd.concat([_muni("0001", "A", [30.0], [202500]), _muni("0002", "B", [5000.0], [202500])])
    ageing = pd.concat([_muni("0001", "A", [250.0], [202500]), _muni("0002", "B", [90.0], [202500])])
    migration = pd.concat([_muni("0001", "A", [-40.0], [202500]), _muni("0002", "B", [500.0], [202500])])
    f = scoring.municipal_features(sales, None, density=density, ageing=ageing, migration=migration).set_index("dico")
    assert f.loc["0001", "density"] == pytest.approx(30.0)
    assert f.loc["0001", "ageing_index"] == pytest.approx(250.0)
    assert f.loc["0001", "migration_balance"] == pytest.approx(-40.0)
    assert f.loc["0002", "density"] == pytest.approx(5000.0)
    # sem dados demográficos: continua a funcionar, campos vazios
    f2 = scoring.municipal_features(sales, None).set_index("dico")
    assert pd.isna(f2.loc["0001", "density"])
    assert pd.isna(f2.loc["0001", "ageing_index"])
    assert pd.isna(f2.loc["0001", "migration_balance"])


def test_national_scores_direction():
    idx = [f"{y}Q{q}" for y in range(2010, 2026) for q in range(1, 5)]
    calm = pd.DataFrame({"period": idx, "value": [100 * 1.005 ** i for i in range(len(idx))]})
    hot = calm.copy()
    hot.loc[hot.index[-6:], "value"] *= [1.02, 1.05, 1.09, 1.14, 1.2, 1.28]
    s_calm = scoring.national_scores(calm, None, None)
    s_hot = scoring.national_scores(hot, None, None)
    assert s_hot["overall"] > s_calm["overall"]
    assert scoring.national_scores(None, None, None)["overall"] is None


def test_geo_attach_and_slim():
    gj = {"features": [
        {"properties": {"DICO": "1106"}, "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}},
        {"properties": {"municipality": "São João da Madeira"}, "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}},
        {"properties": {"municipality": "Desconhecido"}, "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}}]}
    out, unmatched = geo.attach_dico(gj, ["dico"], ["municipality"], {geo.norm_name("Sao Joao da Madeira"): "1309"})
    assert [f["properties"].get("dico") for f in out["features"]] == ["1106", "1309", None]
    assert unmatched == ["Desconhecido"]
    slim = geo.slim_geojson(out, {"1106": {"band": "red"}})
    assert len(slim["features"]) == 2 and slim["features"][0]["properties"]["band"] == "red"


def test_ambiguity_error_lists_labels_and_dim_labels():
    payload = [{"Dados": {"2024": [
        {"geocod": "1701106", "valor": "1", "dim_3": "H1", "dim_3_t": "Total"},
        {"geocod": "1701106", "valor": "2", "dim_3": "H11", "dim_3_t": "Apartamento"}]}}]
    df = ine.parse_response(payload, "X")
    with pytest.raises(ine.AmbiguousDimensionError, match="Apartamento"):
        ine.apply_dim_filters(df, None, "X")
    assert ine.dim_labels(df, {"dim_3": "H11"}) == "dim_3=H11 'Apartamento'"


def test_ingest_falls_back_to_cached_snapshot(tmp_path, monkeypatch):
    from imopt import pipeline
    clean = tmp_path / "clean"
    clean.mkdir()
    pd.DataFrame({"dico": ["1106"], "value": [1.0]}).to_parquet(clean / "ine_sales_price_12m.parquet")
    cfg = {"ine": {"base_url": "http://x", "lang": "PT",
                   "indicators": {"sales_price_12m": {"varcd": "0012234"}}}}

    def boom(*a, **k):
        raise RuntimeError("timeout")
    monkeypatch.setattr(pipeline.ine, "fetch", boom)
    frames, status = pipeline.ingest_ine(cfg, tmp_path, "20260930")
    assert "sales_price_12m" in frames and status["sales_price_12m"].startswith("CACHE")
    # sem cache, o indicador obrigatório continua a falhar alto
    (clean / "ine_sales_price_12m.parquet").unlink()
    with pytest.raises(RuntimeError):
        pipeline.ingest_ine(cfg, tmp_path, "20260930")


def test_ine_auto_mode_gives_up_after_3_failures_and_retries_at_the_end(tmp_path, monkeypatch):
    from imopt import pipeline
    clean = tmp_path / "clean"
    clean.mkdir()
    keys = list("abcde")
    for k in keys:
        pd.DataFrame({"dico": ["1"], "value": [1.0]}).to_parquet(clean / f"ine_{k}.parquet")
    cfg = {"ine": {"base_url": "http://x", "indicators": {k: {"varcd": str(i), "optional": True} for i, k in enumerate(keys)}}}
    calls = []

    def boom(*args, **kw):
        calls.append(kw)
        raise RuntimeError("connect timeout")
    monkeypatch.setattr(pipeline.ine, "fetch", boom)
    monkeypatch.setenv("IMOPT_INE_MODE", "auto")
    frames, status = pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    # 3 falhas seguidas e desiste; na segunda volta, outra vez no máximo 3; 1 tentativa rápida de cada vez
    assert len(calls) == 6 and all(c["retries"] == 1 for c in calls)
    assert all(status[k].startswith("CACHE") for k in keys)
    calls.clear()
    monkeypatch.setenv("IMOPT_INE_MODE", "cache")
    pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    assert calls == []                                        # nunca toca na rede


def test_ine_intermittent_failure_recovers_in_second_pass(tmp_path, monkeypatch):
    from imopt import pipeline
    payload = [{"Dados": {"2026T1": [{"geocod": "1701106", "geodsg": "Lisboa", "valor": "5000"}]}}]
    seen = {}

    def flaky(base, varcd, *a, **kw):
        seen[varcd] = seen.get(varcd, 0) + 1
        if varcd == "2" and seen[varcd] == 1:
            raise RuntimeError("connect timeout")
        return payload
    monkeypatch.setattr(pipeline.ine, "fetch", flaky)
    monkeypatch.setenv("IMOPT_INE_MODE", "auto")
    cfg = {"ine": {"base_url": "x", "indicators": {"a": {"varcd": "1"}, "b": {"varcd": "2"}, "c": {"varcd": "3"}}}}
    frames, status = pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    assert all(status[k].startswith("ok") for k in "abc") and seen == {"1": 1, "2": 2, "3": 1}


def test_geocod_with_letters_in_nuts3_is_municipality():
    assert ine.classify_level("11A1312") == "municipality"      # Porto (AMP)
    assert ine.dico_from_geocod("11A1312") == "1312"
    assert ine.classify_level("1701106") == "municipality"      # Lisboa
    assert ine.dico_from_geocod("1701106") == "1106"
    assert ine.classify_level("16B1004") == "municipality"
    assert ine.classify_level("11A") == "nuts3" and ine.classify_level("150") == "nuts3"
    assert ine.classify_level("PT") == "national" and ine.classify_level("11") == "nuts2"
    assert ine.dico_from_geocod("11A") is None


def test_volatile_municipality_is_flagged_and_shrunk():
    import numpy as np
    qs = [y * 100 + q for y in range(2022, 2027) for q in range(1, 5)][:17]
    rows = []
    for i in range(12):                       # 11 estáveis com crescimento crescente, 1 muito volátil
        d = f"{i + 1:04d}"
        if i == 11:
            vals = [100 * (1.8 if k % 2 else 0.6) for k in range(len(qs))]
            vals[-1] = vals[-5] * 2.5          # +150% a 1 ano
        else:
            vals = [100 * (1 + 0.005 * (i + 1)) ** k for k in range(len(qs))]
        rows.append(pd.DataFrame({"dico": d, "geoname": d, "sort_key": qs, "value": vals, "period": [str(k) for k in qs]}))
    f = scoring.municipal_features(pd.concat(rows), None).set_index("dico")
    assert bool(f.loc["0012", "volatile"]) and f["volatile"].sum() >= 1
    assert abs(f.loc["0012", "score_overall"] - 50) <= 25 + 1e-9    # atenuado: no máximo 50 ± 25


def test_build_outputs_exports_all_euribor_series(tmp_path):
    import json
    from imopt import demo, pipeline
    frames, macro_frames = demo.demo_frames()
    pipeline.build_outputs(frames, macro_frames, {}, {}, tmp_path, None, demo=True)
    nat = json.loads((tmp_path / "national.json").read_text(encoding="utf-8"))
    for k in ("euribor_3m", "euribor_6m", "euribor_12m"):
        assert len(nat["series"][k]) > 100, k
    # o score nacional continua a usar só a variação da 12M
    assert "euribor_change_12m" in nat["components"]


def test_monthly_to_quarterly_only_complete_quarters():
    from imopt import macro
    df = pd.DataFrame({"period": ["2024-01", "2024-02", "2024-03", "2024-04", "2024-05"],
                       "value": [100.0, 101.0, 102.0, 110.0, 111.0]})
    q = macro.monthly_to_quarterly(df)
    assert list(q["period"]) == ["2024Q1"] and q["value"].iloc[0] == pytest.approx(101.0)


def test_real_index_deflates_and_rebases_2015():
    from imopt import pipeline
    per = [f"{y}Q{q}" for y in (2015, 2016) for q in range(1, 5)]
    nominal = pd.DataFrame({"period": per, "value": [100.0] * 4 + [110.0] * 4})
    hicp = pd.DataFrame({"period": per, "value": [100.0] * 4 + [105.0] * 4})
    real = pipeline.real_index(nominal, hicp).set_index("period")["value"]
    assert real["2015Q3"] == pytest.approx(100.0)
    assert real["2016Q1"] == pytest.approx(110 / 105 * 100)
    assert pipeline.real_index(nominal, None) is None


def test_build_outputs_exports_real_hpi(tmp_path):
    import json
    from imopt import demo, pipeline
    frames, macro_frames = demo.demo_frames()
    pipeline.build_outputs(frames, macro_frames, {}, {}, tmp_path, None, demo=True)
    nat = json.loads((tmp_path / "national.json").read_text(encoding="utf-8"))
    assert len(nat["series"]["hpi_real"]) > 50


def test_ine_live_summary_drives_workflow_retries(tmp_path):
    import json
    from imopt import pipeline
    st = {"a": "ok (10 linhas, 2026Q1)", "b": "ERRO: dims", "c": "sem código (config)", "geo": "CACHE (download falhou)"}
    assert pipeline.ine_live(st) == {"live": True, "n_ok": 1, "n_cache": 0, "n_refused": 0, "n_error": 1}
    st["d"] = "CACHE (INE indisponível)"
    assert pipeline.ine_live(st)["live"] is False
    pipeline.write_ine_status(st, tmp_path)
    assert json.loads((tmp_path / "clean" / "ine_status.json").read_text())["live"] is False


def test_static_series_are_asked_for_only_once(tmp_path, monkeypatch):
    """Censos 2021: com uma cópia guardada não se pede ao INE; sem ela (ou vazia), pede-se."""
    from imopt import pipeline
    clean = tmp_path / "clean"
    clean.mkdir()
    cfg = {"ine": {"base_url": "http://x", "indicators": {
        "census": {"varcd": "0012502", "optional": True, "static": True},
        "price": {"varcd": "0012234", "optional": True}}}}
    pd.DataFrame({"period": ["2021"], "value": [5970677.0]}).to_parquet(clean / "ine_census.parquet")
    pd.DataFrame({"period": ["2026Q2"], "value": [1.0]}).to_parquet(clean / "ine_price.parquet")
    asked = []

    def refuse(base, varcd, *a, **k):
        asked.append(varcd)
        raise RuntimeError("timeout")
    monkeypatch.setattr(pipeline.ine, "fetch", refuse)
    frames, status = pipeline.ingest_ine(cfg, tmp_path, "d")
    assert asked == ["0012234"]
    assert frames["census"]["value"].iloc[0] == 5970677.0 and status["census"].startswith("ok (cache: 1 linhas de 2021")
    # um build que não chegou ao INE continua a contar como tal, e é repetido
    assert pipeline.ine_live(status)["live"] is False
    asked.clear()
    pd.DataFrame({"period": [], "value": []}).to_parquet(clean / "ine_census.parquet")
    pipeline.ingest_ine(cfg, tmp_path, "d")
    assert "0012502" in asked


REFUSAL = [{"Sucesso": {"Falso": [{"IndicadorCod": "0012502", "Lingua": "PT", "DataExtracao": "2026-12-22",
                                   "Msg": "motivo do INE"}]}}]


def test_refusal_keeps_the_reason_ine_gives():
    with pytest.raises(ine.RefusedError, match="motivo do INE") as e:
        ine.parse_response(REFUSAL, "0012502")
    assert "Lingua" not in str(e.value)
    with pytest.raises(ine.RefusedError, match="outra coisa"):   # outro formato: o início da resposta
        ine.parse_response({"outra coisa": 1}, "0012502")


def test_refused_code_does_not_repeat_the_build_but_no_contact_does(tmp_path, monkeypatch):
    """Dezembro de 2026: o INE respondia a 59 indicadores e recusava 5; o build inteiro repetia-se todos os dias."""
    from imopt import pipeline
    clean = tmp_path / "clean"
    clean.mkdir()
    keys = ["good", "refused", "after"]
    for k in keys:
        pd.DataFrame({"dico": ["1106"], "value": [1.0]}).to_parquet(clean / f"ine_{k}.parquet")
    cfg = {"ine": {"base_url": "http://x", "indicators": {k: {"varcd": k, "optional": True} for k in keys}}}
    data = [{"Dados": {"2024": [{"geocod": "1701106", "geodsg": "Lisboa", "valor": "1"}]}}]
    down = set()

    def fetch(base, varcd, *a, **k):
        if varcd in down:
            raise RuntimeError("connect timeout")
        return REFUSAL if varcd == "refused" else data
    monkeypatch.setattr(pipeline.ine, "fetch", fetch)
    monkeypatch.setenv("IMOPT_INE_MODE", "auto")

    frames, status = pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    assert set(frames) == set(keys)                              # o recusado usa o snapshot
    assert status["refused"].startswith(pipeline.REFUSED) and "motivo do INE" in status["refused"]
    out = pipeline.write_ine_status(status, tmp_path)
    assert out["live"] is True and (out["n_ok"], out["n_refused"]) == (2, 1) and out["last_live"] == out["date"]

    down.add("after")                                            # um por contactar: tenta-se outra vez mais tarde
    _, status = pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    assert pipeline.ine_live(status)["live"] is False
    only_refused = {"a": status["refused"]}
    assert pipeline.ine_live(only_refused)["live"] is False      # tudo recusado: não é um build com dados do INE


def test_years_back_asks_one_year_at_a_time_and_keeps_older_years(tmp_path, monkeypatch):
    import datetime as dt
    from imopt import pipeline
    last = dt.date.today().year - 1
    cfg = {"ine": {"base_url": "http://x", "indicators": {
        "lic": {"varcd": "0000087", "optional": True, "years_back": 3, "dims": {"dim_3": "T"}}}}}
    unpublished, asked = {last}, []

    def year(y, v):
        return [{"Dados": {str(y): [{"geocod": "1701106", "geodsg": "Lisboa", "valor": v, "dim_3": "T", "dim_3_t": "Total"},
                                    {"geocod": "1701106", "geodsg": "Lisboa", "valor": "9", "dim_3": "1", "dim_3_t": "T0"}]}}]

    def fetch(base, varcd, lang, dims, **k):
        y = int(dims["api_Dim1"].removeprefix("S7A"))
        asked.append(y)
        return REFUSAL if y in unpublished else year(y, "2")
    monkeypatch.setattr(pipeline.ine, "fetch", fetch)
    monkeypatch.setenv("IMOPT_INE_MODE", "auto")
    old = ine.apply_dim_filters(pd.concat([ine.parse_response(year(y, "1"), "x") for y in (last - 5, last - 1)]), {"dim_3": "T"}, "x")
    (tmp_path / "clean").mkdir()
    old.to_parquet(tmp_path / "clean" / "ine_lic.parquet")

    frames, status = pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    assert asked == [last, last - 1, last - 2]
    got = {k: list(g["value"]) for k, g in frames["lic"].groupby("period")}
    # o ano por publicar não estraga nada; os pedidos substituem os antigos; o mais antigo fica; nada repetido
    assert got == {str(last - 5): [1.0], str(last - 2): [2.0], str(last - 1): [2.0]}
    assert status["lic"].startswith("ok")
    assert len(pd.read_parquet(tmp_path / "clean" / "ine_lic.parquet")) == 3

    unpublished.update({last - 1, last - 2})                     # tudo recusado: usa o snapshot e diz porquê
    frames, status = pipeline.ingest_ine(cfg, tmp_path, "d", pause=0)
    assert status["lic"].startswith(pipeline.REFUSED) and len(frames["lic"]) == 3


def test_census_config_asks_ine_for_a_single_period():
    import yaml
    from pathlib import Path
    ind = yaml.safe_load((Path(__file__).parent.parent / "config" / "sources.yml").read_text(encoding="utf-8"))["ine"]["indicators"]
    census = [s for s in ind.values() if s.get("varcd") == "0012502"]
    assert len(census) == 4 and all(s["dims"]["api_Dim1"] == "S7A2021" for s in census)
    assert ind["lic_dwellings"]["years_back"] >= 4               # 3 publicados + o que ainda pode não ter saído
