"""Türkçe sayı biçimi: binlik ayırıcı nokta, ondalık ayırıcı virgül."""


def fmt(v, d=0):
    s = f"{float(v):,.{d}f}"
    return s.replace(",", " ").replace(".", ",").replace(" ", ".")
