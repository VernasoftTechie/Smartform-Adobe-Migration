
*----------------------------------------------------------------------*
* Title         : DCP INVOICE
*----------------------------------------------------------------------*
* Project Rel.  :
* Object Type   : Smartforms for Invoice
* Author        : Sagar(User ID : SAGAR)
*----------------------------------------------------------------------*
* Program description:
* DCP Invoice
*----------------------------------------------------------------------*
* Change-History: Change history
* Date | Transport no. | UserName | Description
* 08.07.2013 DCDK905874  ABAP02     Invoice add vat% logic.
* 28.02.2014 DCDK912250  ABAP02     WNG_1402238_SD_Surcharge on Invoice - 28.02.2014
* 24.11.2014 DCDK918054  ABAP06     WZM_SD_Zambia_Rollout
* 23.12.2014 DCDK918418  ABAP06     WZM_SD_Debit/Credit SF Amt words corrections (Roll out)
*-----------------------------------------------------------------------

REPORT  yrlb_invoice.

TABLES : nast.

INITIALIZATION.

* DATA DECLRATIONS FOR SALES DOCUMENT: HEADER DATA
  DATA:v_vbeln      TYPE vbak-vbeln,             " SALES DOCUMENT
       v_kunnr      TYPE vbak-kunnr,               "SOLD-TO PARTY
       p_vbeln      TYPE vbak-vbeln,               "PARENT SO
       v_erdat      TYPE vbak-erdat,               "Date on Which Record Was Created

* ----DATA DECLRATIONS FOR  BILLING DOCUMENT: HEADER DATA---

       v1_vbeln     TYPE vbrk-vbeln,             "  BILLING DOCUMENT
       v1_fkdat     TYPE vbrk-fkdat,           "BILLING DATE FOR BILLING INDEX AND PRINTOUT
       v1_fkart     TYPE vbrk-fkart,               " BILLING TYPE
       v1_knumv     TYPE vbrk-knumv,                "DOC.CONDITION
       v1_waerk     TYPE vbrk-waerk,             " Doc Currency      " ADDED BY Prasad.
       v1_vkorg     TYPE vbrk-vkorg,             " Sales Org.

* ----DATA DECLRATIONS FOR ADDRESS DETAILES

       c_name1      TYPE name1_gp,                 "NAME
       c_ort01      TYPE ort01_gp,                 "CITY
       c_land1      TYPE land1_gp,                 "COUNTRY KEY
       c_stras      TYPE stras_gp,                 "HOUSE NO AND STREET
       c_pstlz      TYPE kna1-pstlz,               "POSTAL CODE

* ---DESCRIPTION FOR DESTINATION

       v4_spras     TYPE spras,                    "LANUAGE
       v4_bland     TYPE regio,                      "REGION
       v4_bezei     TYPE bezei20,                  "DESCRIPTION

       is_likp      TYPE likp,
       is_transport TYPE ysdtrasdetails,

*---- INTERNAL TABLE AND WORK AREA DECLRATION FOR THE BILLING ITEM

       it_vbrp      TYPE TABLE OF vbrp.
  "WA_VBRP TYPE VBRP.

  TYPES:BEGIN OF ty_konv,
          knumv TYPE konv-knumv,
          kposn TYPE konv-kposn,
          krech TYPE konv-krech,
          kbetr TYPE konv-kbetr,
        END OF ty_konv.
  DATA:ls_konv   TYPE ty_konv,
       lt_konv   TYPE TABLE OF ty_konv,

       lt_tvaut  TYPE TABLE OF tvaut,
       ls_tvaut  LIKE LINE OF lt_tvaut,

       v2_vbeln  TYPE vbrp-vbeln,
       v_werks   TYPE werks_d,
       v2_fkimg  TYPE vbrp-fkimg,
       v2_kzwi5  TYPE vbrp-kzwi5,
       v2_kzwi4  TYPE vbrp-kzwi4,
       v2_price  TYPE wrbtr,
       v2_werks  TYPE vbrp-werks,
*      V2_PRICE1 TYPE WRBTR,
       v3_regio  TYPE kna1-regio,
       v2_name1  TYPE name1,
       v2_aubel  TYPE vbrp-aubel,
       v2_vgbel  TYPE vbrp-vgbel,
       v_total1  TYPE kzwi5,
       v_total   TYPE kzwi5,
       v_vat     TYPE kzwi3,
       v_spell1  TYPE spell,
*      V_FKIMG TYPE PC207-BETRG,
*      V_WORDS(300) TYPE C,
       v_words   TYPE string,
       lv_kunnr  TYPE kunnr,
       v_flag    TYPE char1 VALUE ' ',
       v_augru   TYPE augru,
       v2_bezei  TYPE bezei40,
*      V_NETWR TYPE I,
       lv_unit   TYPE meins,
       landx50   TYPE landx50,
       lv_kbetr  TYPE konv-kbetr,
       ls_spell  TYPE spell,
       lv_percen TYPE konv-kbetr.                " Percentage calcuation.

  DATA:
    "v_subcharge TYPE vbrk-netwr,
    v_subcharge1 TYPE vbrk-netwr,
    v_subcharge2 TYPE vbrk-netwr,
    v_discount1  TYPE konv-kwert,
    v_discount2  TYPE konv-kwert,

    v_zvt2       TYPE konv-kwert,
    v_zvat       TYPE  konv-kwert.


*added by Babu Zachariah DCDK918054
  TYPES : BEGIN OF ts_setleaf,
            setname TYPE setnamenew,
            valfrom TYPE setvalmin,
          END OF ts_setleaf.
  DATA : lt_setleaf    TYPE STANDARD TABLE OF ts_setleaf,
         ls_setleaf    TYPE ts_setleaf,
         gv_amt_word   TYPE string,
         lv_land1      TYPE land1,
         ls_ycurrdenom TYPE ycurrdenom.
*end of addition by Babu Zachairah DCDK918054


** SOC by Kalyan Kumar
  DATA : gv_flag         TYPE flag,
         gv_flag1        TYPE flag,
         gv_ind          TYPE i,
         gv_vbeln        TYPE vbak-vbeln,
         gv_kunnr        TYPE kna1-kunnr,
         gv_bukrs        TYPE vbak-bukrs_vf,
         gt_otfdata      LIKE itcoo OCCURS 0 WITH HEADER LINE,
         gs_doc_head     TYPE thead,
         gt_text         TYPE TABLE OF tline,
         gv_disclaimer   TYPE string,
         gv_sender_email TYPE adr6-smtp_addr,
         gt_lines        TYPE STANDARD TABLE OF tline WITH HEADER LINE,
         gt_docs         TYPE STANDARD TABLE OF docs,
         gv_len_in       LIKE sood-objlen,
         gv_smtp_addr    TYPE adr6-smtp_addr,
         gv_value        TYPE flag,
         go_dcument      TYPE REF TO cl_document_bcs,
         gv_subject      TYPE so_obj_des,
         go_send_request TYPE REF TO cl_bcs.
  CONSTANTS gc_html TYPE char03 VALUE 'HTM'.

  TYPES : BEGIN OF ty_str,
            ruuid   TYPE vbfa-ruuid,
            vbelv   TYPE vbfa-vbelv,
            vbeln   TYPE vbfa-vbeln,
            vbtyp_n TYPE vbfa-vbtyp_n,
          END OF ty_str.

  DATA : gt_vbfa TYPE TABLE OF ty_str.

  IMPORT gv_flag  TO gv_flag
         gv_vbeln TO gv_vbeln
         gv_kunnr TO gv_kunnr
         gv_bukrs TO gv_bukrs
         lt_vbfa  TO gt_vbfa FROM MEMORY ID 'ZDMS_INV'.          "Importing from ZCL_ZRLB_INVOICE_PROJE_DPC_EXT - hitting from ODATA

  IF gv_vbeln IS NOT INITIAL.
    IF sy-cprog CP '/VSHANEYA*'.
      EXIT.
    ENDIF.

    PERFORM mail_body.
    LOOP AT gt_vbfa INTO DATA(gs_vbfa).
      CLEAR nast-objky.
      PERFORM clear_data.
      nast-objky = gs_vbfa-vbeln.
      PERFORM get_data.
      PERFORM print_data.
    ENDLOOP.
    IF gv_value IS NOT INITIAL.
      PERFORM send_email.
    ENDIF.
    EXPORT gv_ind TO MEMORY ID 'ZDMS_INV_IND'.          "Exporting to ZCL_ZRLB_INVOICE_PROJE_DPC_EXT
  ENDIF.
** EOC by Kalyan Kumar
*&---------------------------------------------------------------------*
*&      FORM  ENTRY
*&---------------------------------------------------------------------*
*       TEXT
*----------------------------------------------------------------------*
*      -->RETURN_CODE  TEXT
*      -->US_SCREEN    TEXT
*----------------------------------------------------------------------*
FORM entry  USING return_code TYPE sy-subrc us_screen TYPE c. "#EC

*** Added by Zubin on 02.06.20 (To bypass spool generation during replication through Haneya)
  IF sy-cprog CP '/VSHANEYA*'.
    EXIT.
  ENDIF.

  IF nast-objky IS NOT INITIAL.

    PERFORM clear_data.
    PERFORM get_data.
    PERFORM print_data.

    IF sy-subrc = 0.
      CLEAR return_code.
    ENDIF.

  ENDIF.
ENDFORM.                    "ENTRY

*&---------------------------------------------------------------------*
*&      FORM  GET_DATA
*&---------------------------------------------------------------------*
*       TEXT
START-OF-SELECTION.
*----------------------------------------------------------------------*
*  -->  P1        TEXT
*  <--  P2        TEXT
*----------------------------------------------------------------------*
FORM get_data .
*  DATA:LV_VBELN TYPE VBAP-VBELN.

  v1_vbeln  = nast-objky.

* -------------FETCHING THE HEADET DATA FROM VBRK TABLE-----------------
  SELECT SINGLE vbeln fkdat fkart vkorg knumv waerk FROM vbrk INTO (v1_vbeln, v1_fkdat,v1_fkart , v1_vkorg , v1_knumv ,v1_waerk) WHERE vbeln = v1_vbeln.
* -------------FETCHING THE ITEM DATA FROM VBRP TABLE-----------------.

  DATA : lt_vbrp_temp LIKE it_vbrp,
         ls_vbrp_temp LIKE LINE OF lt_vbrp_temp.
  FIELD-SYMBOLS : <fs_vbrp> LIKE LINE OF lt_vbrp_temp.

  SELECT *  FROM vbrp INTO CORRESPONDING FIELDS OF TABLE it_vbrp
                                    WHERE vbeln = v1_vbeln.

*--------------FETCHING THE VAT % FROM KONV TABLE____________*
  CLEAR lv_percen.                                                             " Added by karthikeyan s for fetching vat% from Anurag metha - 08.07.2013
*-Begin of HANA Adaptation
*---Old
*  SELECT SINGLE KBETR FROM KONV INTO LV_PERCEN WHERE KNUMV = V1_KNUMV
*                                                AND  KSCHL = 'ZVT1'.
*---New
  SELECT kbetr UP TO 1 ROWS FROM v_konv INTO @lv_percen WHERE knumv = @v1_knumv
                                                  AND  kschl = 'ZVT1'.
  ENDSELECT.
*-End of HANA Adaptation

  IF lv_percen IS NOT INITIAL.
    lv_percen = ( lv_percen / 10 ).
  ENDIF.

*--------------FETCHING THE FREIGHT CHARGES FROM KONV TABLE____________*

*-Begin of HANA Adaptation
*---Old
*  SELECT KNUMV KPOSN KRECH KBETR FROM KONV INTO TABLE LT_KONV  WHERE KNUMV = V1_KNUMV
*                                              AND KRECH = 'D'.
*---New
  SELECT knumv, kposn, krech, kbetr FROM v_konv INTO TABLE @lt_konv  WHERE knumv = @v1_knumv
                                              AND krech = 'D'.
  SORT it_vbrp BY vbeln posnr.
*-End of HANA Adaptation

  CLEAR v2_fkimg.

  LOOP AT  it_vbrp ASSIGNING <fs_vbrp>.

    READ TABLE lt_konv INTO ls_konv WITH KEY kposn = <fs_vbrp>-posnr.

*********************************************
*aham commented out the line below 17.02.2017
**************************************************
    " MOVE:ls_konv-kbetr TO lv_kbetr.
    AT NEW vbeln.
      CALL FUNCTION 'CONVERSION_EXIT_ALPHA_OUTPUT'
        EXPORTING
          input  = <fs_vbrp>-posnr
        IMPORTING
          output = ls_vbrp_temp-posnr.

      MOVE : <fs_vbrp>-matnr TO ls_vbrp_temp-matnr,
             <fs_vbrp>-arktx TO ls_vbrp_temp-arktx,
             <fs_vbrp>-meins TO ls_vbrp_temp-meins,
             <fs_vbrp>-netwr TO ls_vbrp_temp-netwr,
             <fs_vbrp>-aubel TO ls_vbrp_temp-aubel,
             <fs_vbrp>-erdat TO ls_vbrp_temp-erdat,
             <fs_vbrp>-augru_auft TO ls_vbrp_temp-augru_auft.

    ENDAT.
    MOVE: ls_vbrp_temp-augru_auft TO v_augru.

    CASE <fs_vbrp>-meins.
      WHEN 'EA'.
        lv_unit = 'EA'.

      WHEN 'TO'.
        lv_unit = 'TO'.
      WHEN 'NO'.
        lv_unit = 'NO'.
      WHEN OTHERS.
        lv_unit = <fs_vbrp>-meins.
    ENDCASE.



    ADD <fs_vbrp>-fkimg TO v2_fkimg  .
    ADD <fs_vbrp>-kzwi5 TO v2_kzwi5 .
    ADD <fs_vbrp>-kzwi4 TO v2_kzwi4 .
    ADD <fs_vbrp>-kzwi3 TO v_vat .
    ADD <fs_vbrp>-fkimg TO ls_vbrp_temp-fkimg.
    ADD <fs_vbrp>-kzwi4 TO ls_vbrp_temp-kzwi4.
*  break developer.
*

    IF NOT v2_kzwi4 IS INITIAL.
*************************
*aham edited, commented out the line below and added line 249 17.02.2017***
      "V2_PRICE1 = V2_PRICE1 + ( V2_KZWI4 / V2_FKIMG ).
      lv_kbetr = lv_kbetr + ( v2_kzwi4 / v2_fkimg ).
    ENDIF.

*-Begin of HANA Adaptation
*---Old
*    SELECT SINGLE vbeln werks vgbel aubel FROM vbrp INTO (v2_vbeln,v2_werks,v2_vgbel,v2_aubel)
*                                                                       WHERE vbeln = v1_vbeln.
*---New
    SELECT vbeln werks vgbel aubel FROM vbrp UP TO 1 ROWS
                                   INTO (v2_vbeln,v2_werks,v2_vgbel,v2_aubel)
                                  WHERE vbeln = v1_vbeln
                                  ORDER BY PRIMARY KEY.
    ENDSELECT.
*-End of HANA Adaptation

    SELECT SINGLE vbeln erdat kunnr ihrez FROM vbak
      INTO (v_vbeln ,v_erdat, v_kunnr, p_vbeln) WHERE vbeln = v2_aubel  .
*************************added by abap2 **************************

***********************Uwem Changes********************************************
*    SELECT SINGLE netwr FROM yrlb_invoice_tab INTO v_subcharge
*      WHERE matnr = ls_vbrp_temp-matnr.
*       and  werks = ls_vbrp_temp-werks.

    IF v1_vkorg EQ '1000'.
*      v_subcharge1 = ( v_subcharge / 105 ) * 100 * v2_fkimg .
*      v_subcharge2 = ( v_subcharge1 / v2_fkimg ).


*-Begin of HANA Adaptation
*---Old
*          SELECT SINGLE KWERT FROM KONV INTO V_SUBCHARGE1 WHERE KNUMV = V1_KNUMV
*                                                    AND  KSCHL = 'ZSRG'.
*---New
      SELECT kwert UP TO 1 ROWS FROM v_konv INTO @v_subcharge1 WHERE knumv = @v1_knumv
                                                AND  kschl = 'ZSRG'.
      ENDSELECT.
*-End of HANA Adaptation

      v_subcharge2 = ( v_subcharge1 / v2_fkimg ) * -1.

*-Begin of HANA Adaptation
*---Old
*            SELECT SINGLE KWERT FROM KONV INTO V_DISCOUNT1 WHERE KNUMV = V1_KNUMV
*                                                      AND  KSCHL = 'ZDIS'.
*---New
      SELECT kwert UP TO 1 ROWS FROM v_konv INTO @v_discount1 WHERE knumv = @v1_knumv
                                                AND  kschl = 'ZDIS'.
      ENDSELECT.
*-End of HANA Adaptation

      v_discount2 =  ( v_discount1 / v2_fkimg ) * -1.

    ENDIF.
***********************End of Uwem Changes****************************************
********************* end of changes********************************

*****************************aham changes********************************************

*-Begin of HANA Adaptation
*---Old
*    SELECT SINGLE KWERT FROM KONV INTO V_ZVT2 WHERE KNUMV = V1_KNUMV
*                                          AND  KSCHL = 'ZVT2'.
*---New
    SELECT kwert UP TO 1 ROWS FROM v_konv INTO @v_zvt2 WHERE knumv = @v1_knumv
                                          AND  kschl = 'ZVT2'.
    ENDSELECT.
*-End of HANA Adaptation

    v_zvt2 = v_zvt2 * -1.

    v_vat = v_vat + v_zvt2.

*          SELECT SINGLE kwert FROM konv INTO v_zvat WHERE knumv = v1_knumv
*                                                AND  kschl = 'ZVAT'.
*************************aham changes ends here***************************************

    AT END OF vbeln.
      v_total1 = v_total1 + v2_kzwi5 + v_vat + v2_kzwi4 .


      IF NOT v2_kzwi5 IS INITIAL.
        IF v1_vkorg = '1000' AND v_erdat GT '20140227'.
          v2_kzwi5 = v2_kzwi5 - v_subcharge1 - v_discount1.
          v2_price = v2_price + ( v2_kzwi5 / v2_fkimg ). "#EC CI_FLDEXT_OK[2610650]
        ELSE.
          v2_price = v2_price + ( v2_kzwi5 / v2_fkimg ). "#EC CI_FLDEXT_OK[2610650]
        ENDIF.
      ENDIF.


      MOVE : v2_kzwi5 TO ls_vbrp_temp-kzwi5.
      " Add document No for Header Amount Calculation in the form
      " added uder TR DCDK944922
      ls_vbrp_temp-vbeln = <fs_vbrp>-vbeln.
      APPEND ls_vbrp_temp TO lt_vbrp_temp.
    ENDAT.
  ENDLOOP.

  IF lt_vbrp_temp[] IS NOT INITIAL.
    CLEAR : it_vbrp[].
    it_vbrp[] = lt_vbrp_temp[].
  ENDIF.

*  CLEAR:WA_VBRP.

*  SELECT SINGLE vbeln werks vgbel aubel FROM vbrp INTO (v2_vbeln,v2_werks,v2_vgbel,v2_aubel)
*                                                                     WHERE vbeln = v1_vbeln.

*  SELECT SINGLE vbeln kunnr ihrez FROM vbak INTO (v_vbeln ,v_kunnr, p_vbeln) WHERE vbeln = v2_aubel  .

  SELECT SINGLE * FROM likp INTO is_likp WHERE vbeln = v2_vgbel.

  SELECT SINGLE name1 ort01 land1 stras pstlz FROM kna1 INTO
                                      (c_name1, c_ort01,c_land1,c_stras,c_pstlz) WHERE kunnr = v_kunnr.

  SELECT SINGLE landx50 FROM t005t INTO landx50 WHERE spras = 'EN'
                                                  AND land1 = c_land1.
  SELECT SINGLE regio FROM kna1 INTO v3_regio WHERE kunnr = is_likp-kunnr.

  SELECT SINGLE werks name1 kunnr FROM t001w INTO (v_werks,v2_name1, lv_kunnr)
                                                           WHERE werks = v2_werks.

  IF sy-subrc EQ 0.
    SELECT SINGLE name1  FROM kna1 INTO v2_name1 WHERE kunnr = lv_kunnr.
  ENDIF.

  SELECT SINGLE trans_name truck_no driver FROM likp INTO is_transport
                                                        WHERE vbeln = is_likp-vbeln.

  SELECT SINGLE spras bland bezei FROM t005u INTO (v4_spras, v4_bland, v4_bezei)
                                                   WHERE  bland = v3_regio
                                                   AND  land1 = c_land1
                                                   AND spras = 'EN'.

  SELECT  * FROM tvaut INTO  TABLE lt_tvaut  WHERE spras = 'EN'
                                              AND augru =  v_augru.

  READ TABLE lt_tvaut INTO ls_tvaut WITH KEY augru = v_augru.
  MOVE ls_tvaut-bezei TO v2_bezei.

*  V_FKIMG = V2_FKIMG.
*  CALL FUNCTION 'SPELL_AMOUNT'
*   EXPORTING
*     amount          = v2_fkimg
**     CURRENCY        = ' '
**     FILLER          = ' '
*     language        = sy-langu
*   IMPORTING
*     in_words        = v_words
**   EXCEPTIONS
**     NOT_FOUND       = 1
**     TOO_LARGE       = 2
**     OTHERS          = 3
*            .
*  IF sy-subrc <> 0.
** Implement suitable error handling here
*  ENDIF.

  CALL FUNCTION 'YAMNTTOWORDS'
    EXPORTING
      iv_dec_fig     = v2_fkimg
      iv_parent_uom  = lv_unit
    IMPORTING
      ev_dec_to_wrds = v_words.


*
*  CALL FUNCTION 'HR_IN_CHG_INR_WRDS'
*    EXPORTING
*      AMT_IN_NUM   = V_FKIMG
*    IMPORTING
*      AMT_IN_WORDS = V_WORDS.

*  REPLACE ALL OCCURRENCES OF 'RUPEES' IN V_WORDS WITH SPACE.
*  REPLACE ALL OCCURRENCES OF 'Rupees' IN V_WORDS WITH SPACE.
*  CONDENSE V_WORDS.


ENDFORM.                    " GET_DATA

*&---------------------------------------------------------------------*
*&      FORM  CLEAR_DATA
*&---------------------------------------------------------------------*
*       TEXT
*----------------------------------------------------------------------*
*  -->  P1        TEXT
*  <--  P2        TEXT
*----------------------------------------------------------------------*
FORM clear_data .
  CLEAR: v_vbeln,
        v_kunnr ,
        v_vbeln,
        v1_fkdat,
        v1_fkart ,
        v1_vbeln ,
        c_name1 ,
        c_ort01,
        c_land1,
        c_stras ,
        c_pstlz ,
        landx50,
        v4_bezei ,
        v_total1 ,
        v_total ,
        v_vat ,
        v_spell1,
        v_words,
        v2_price,
*        V2_PRICE1,
        v2_name1,
        v2_vgbel,
        is_likp,
        v_total1,
        v2_kzwi5,
        v_vat,
        v2_kzwi4,
        lv_kbetr,
        v1_waerk.


  REFRESH: it_vbrp.

ENDFORM.                    " CLEAR_DATA

*&---------------------------------------------------------------------*
*&      FORM  PRINT_DATA
*&---------------------------------------------------------------------*
*       TEXT
*----------------------------------------------------------------------*
*  -->  P1        TEXT
*  <--  P2        TEXT
*----------------------------------------------------------------------*
FORM print_data .

  DATA : w_control   TYPE ssfctrlop,
         g_s_output  TYPE ssfcompop,
         lv_devtype  TYPE rspoptype,
         lt_otf_from TYPE ssfcrescl.

  CALL FUNCTION 'SSF_GET_DEVICE_TYPE'
    EXPORTING
      i_language             = 'E'
    IMPORTING
      e_devtype              = lv_devtype
    EXCEPTIONS
      no_language            = 1
      language_not_installed = 2
      no_devtype_found       = 3
      system_error           = 4
      OTHERS                 = 5.
  IF sy-subrc <> 0.
* Implement suitable error handling here
  ENDIF.

  g_s_output-tdprinter = lv_devtype.

  w_control-no_dialog  = 'X'.
  w_control-getotf     = 'X'.
  w_control-langu      = 'E'.

  v_total = v_total1 + v_vat.
  CALL FUNCTION 'SPELL_AMOUNT'
    EXPORTING
      amount    = v_total1
      currency  = 'INR'
      filler    = ' '
      language  = sy-langu
    IMPORTING
      in_words  = v_spell1
    EXCEPTIONS
      not_found = 1
      too_large = 2
      OTHERS    = 3.
  IF sy-subrc <> 0.
    MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
            WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
  ENDIF.


  DATA: lv_fname TYPE rs38l_fnam.

  IF v1_fkart = 'ZF2'.
    v_flag = 'X'.
  ELSEIF v1_fkart = 'ZF8'.
    v_flag = 'X'.
  ENDIF.


*added by Babu Zachariah DCDK918418
*Validation for Surcharge Display in country level.
*For Zambia not requred Surcharge display. For Surcharge vlaidation maintained Setleaf ZSD_COUNTRY_VALID for
*country maintenance. If counry maintained on Setleaf Surcharge will not display for that country.
* Amount in words logic changes base on currecy format

  CLEAR ls_ycurrdenom.
  SELECT setname valfrom FROM setleaf INTO TABLE lt_setleaf
          WHERE setclass = '0000' AND
                setname = 'ZSD_COUNTRY_VALID'.
  IF sy-subrc = 0.
    SELECT SINGLE land1 FROM t001w INTO lv_land1 WHERE werks = v_werks.
    IF sy-subrc = 0.
      READ TABLE lt_setleaf INTO ls_setleaf WITH KEY valfrom = lv_land1."c_land1.
    ENDIF.
    IF sy-subrc = 0.
      CLEAR : v_erdat.
      SELECT SINGLE * FROM ycurrdenom INTO ls_ycurrdenom WHERE curr = v1_waerk.
      CONCATENATE 'AMOUNT IN WORDS :'(a01) v_spell1-word ls_ycurrdenom-word1 'and'
      v_spell1-decword ls_ycurrdenom-word2 'ONLY' INTO gv_amt_word SEPARATED BY space.
    ELSE.
      gv_amt_word = v_spell1-word.

    ENDIF.
  ENDIF.

*end of addition by Babu Zachriah DCDK918418

  IF v_flag = 'X'.
    CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'
      EXPORTING
        formname           = 'YLB_BIL_INVOICE'
      IMPORTING
        fm_name            = lv_fname
      EXCEPTIONS
        no_form            = 1
        no_function_module = 2
        OTHERS             = 3.

    IF sy-subrc <> 0.
      MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
          WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
    ENDIF.

    IF gv_flag IS INITIAL.                    "Condition added by Kalyan Kumar

      CALL FUNCTION lv_fname
        EXPORTING
          v_kunnr          = v_kunnr
          v_vbeln          = v_vbeln
          v1_fkdat         = v1_fkdat
          v1_fkart         = v1_fkart
          v1_vbeln         = v1_vbeln
          v1_waerk         = v1_waerk
          c_name1          = c_name1
          c_ort01          = c_ort01
          c_land1          = c_land1
          c_stras          = c_stras
          c_pstlz          = c_pstlz
          v4_bezei         = v4_bezei
          v_total1         = v_total1
          v_total          = v_total
          v_vat            = v_vat
          v_spell1         = v_spell1
          v_words          = v_words
          v2_price         = v2_price
          v2_price1        = lv_kbetr                         "V2_PRICE1
          v2_name1         = v2_name1
          v2_vgbel         = v2_vgbel
          is_likp          = is_likp
          is_transport     = is_transport
          iv_unit          = lv_unit
          iv_parent_so     = p_vbeln
          lv_percen        = lv_percen
          v_subcharge1     = v_subcharge1
          v_subcharge2     = v_subcharge2
          v_erdat          = v_erdat
          gv_amt_word      = gv_amt_word
          v_discount1      = v_discount1
          v_discount2      = v_discount2
        TABLES
          it_vbrp          = it_vbrp
        EXCEPTIONS
          formatting_error = 1
          internal_error   = 2
          send_error       = 3
          user_canceled    = 4
          OTHERS           = 5.

      IF sy-subrc <> 0.
        MESSAGE ID sy-msgid TYPE sy-msgty NUMBER sy-msgno
                WITH sy-msgv1 sy-msgv2 sy-msgv3 sy-msgv4.
      ENDIF.

    ELSE.

      CALL FUNCTION lv_fname
        EXPORTING
          control_parameters = w_control
          ls_output_options  = g_s_output
          v_kunnr            = v_kunnr
          v_vbeln            = v_vbeln
          v1_fkdat           = v1_fkdat
          v1_fkart           = v1_fkart
          v1_vbeln           = v1_vbeln
          v1_waerk           = v1_waerk
          c_name1            = c_name1
          c_ort01            = c_ort01
          c_land1            = c_land1
          c_stras            = c_stras
          c_pstlz            = c_pstlz
          v4_bezei           = v4_bezei
          v_total1           = v_total1
          v_total            = v_total
          v_vat              = v_vat
          v_spell1           = v_spell1
          v_words            = v_words
          v2_price           = v2_price
          v2_price1          = lv_kbetr
          v2_name1           = v2_name1
          v2_vgbel           = v2_vgbel
          is_likp            = is_likp
          is_transport       = is_transport
          iv_unit            = lv_unit
          iv_parent_so       = p_vbeln
          lv_percen          = lv_percen
          v_subcharge1       = v_subcharge1
          v_subcharge2       = v_subcharge2
          v_erdat            = v_erdat
          gv_amt_word        = gv_amt_word
          v_discount1        = v_discount1
          v_discount2        = v_discount2
        IMPORTING
          job_output_info    = lt_otf_from
        TABLES
          it_vbrp            = it_vbrp
        EXCEPTIONS
          formatting_error   = 1
          internal_error     = 2
          send_error         = 3
          user_canceled      = 4
          OTHERS             = 5.

      IF sy-subrc = 0.
        APPEND LINES OF lt_otf_from-otfdata TO gt_otfdata[].
        CLEAR  lt_otf_from.
        REFRESH it_vbrp.
        CLEAR : w_control, g_s_output, v_kunnr, v_vbeln,  v1_fkdat, v1_fkart, v1_vbeln, v1_waerk, c_name1,  c_ort01, c_land1, c_stras, c_pstlz, v4_bezei,
                v_total1,  v_total,    v_vat,   v_spell1, v_words,  v2_price, lv_kbetr, v2_name1, v2_vgbel, is_likp, is_transport,     lv_unit, p_vbeln,
                lv_percen, v_subcharge1, v_subcharge2, v_erdat, gv_amt_word, v_discount1, v_discount2.
      ENDIF.
    ENDIF.
  ENDIF.

  " Added
*  data : tot_netwr type I,
*         LV_TOTWORDS(100) TYPE C,
*         words type PC207-BETRG.



  " tot_NETWR = TOT_NETWR + v_NETWR.
*  V_WORDS = V_WORDS + tot_netwr.
*  words = v_words.
*  CALL FUNCTION 'SPELL_AMOUNT'
*     EXPORTING
*       AMOUNT          = tot_netwr
*       CURRENCY        = v1_waerk
**       FILLER          = ' '
*       LANGUAGE        = SY-LANGU
*     IMPORTING
*       IN_WORDS        = ls_spell "LV_TOTWORDS
*     EXCEPTIONS
*       NOT_FOUND       = 1
*       TOO_LARGE       = 2
*       OTHERS          = 3
*              .
*    IF SY-SUBRC <> 0.
** Implement suitable error handling here
*    ENDIF.
*
*data : ls_ycurrdenom type ycurrdenom.
*clear ls_ycurrdenom.
*
*select single * from ycurrdenom into ls_ycurrdenom where CURR = v1_waerk.
*concatenate ls_spell-word ls_ycurrdenom-word1 'and' ls_spell-decword ls_ycurrdenom-word2 'ONLY' into LV_TOTWORDS separated by space.


  IF v1_fkart = 'ZL2'.
    v_flag = 'Y'.
  ELSEIF v1_fkart = 'ZG2'.
    v_flag = 'Y'.
  ENDIF.
  IF v_flag = 'Y'.
    CALL FUNCTION 'SSF_FUNCTION_MODULE_NAME'
      EXPORTING
        formname           = 'YCREDITNOTEFORM'
      IMPORTING
        fm_name            = lv_fname
      EXCEPTIONS
        no_form            = 1
        no_function_module = 2
        OTHERS             = 3.
    IF sy-subrc <> 0.
* IMPLEMENT SUITABLE ERROR HANDLING HERE
    ENDIF.

    IF gv_flag IS INITIAL.                             "Condition added by Kalyan Kumar
* BOLT (Window-5, 2026-12-02): YCREDITNOTEFORM_ADT instead of the Smart Form YCREDITNOTEFORM.
* TVARVC selection option ZAB_ADOBE_SF_FALLBACK (type S) with LOW = YCREDITNOTEFORM
* keeps the Smart Form call (ELSE branch, unchanged): UT comparison and rollback.
      SELECT SINGLE low FROM tvarvc INTO @DATA(lv_bolt_sf_fallback) "BOLT
        WHERE name = 'ZAB_ADOBE_SF_FALLBACK' "BOLT
          AND type = 'S' "BOLT
          AND low  = 'YCREDITNOTEFORM'. "BOLT
      IF sy-subrc <> 0. "BOLT
        DATA ls_bolt_outparams TYPE sfpoutputparams. "BOLT
        DATA ls_bolt_docparams TYPE sfpdocparams. "BOLT
        DATA lv_bolt_fm_name   TYPE funcname. "BOLT
* as the Smart Form call without output options: the print dialog appears
        CALL FUNCTION 'FP_JOB_OPEN' "BOLT
          CHANGING "BOLT
            ie_outputparams = ls_bolt_outparams "BOLT
          EXCEPTIONS "BOLT
            cancel          = 1 "BOLT
            usage_error     = 2 "BOLT
            system_error    = 3 "BOLT
            internal_error  = 4 "BOLT
            OTHERS          = 5. "BOLT
        IF sy-subrc = 0. "BOLT
          TRY. "BOLT
            CALL FUNCTION 'FP_FUNCTION_MODULE_NAME' "BOLT
              EXPORTING "BOLT
                i_name     = 'YCREDITNOTEFORM_ADT' "BOLT
              IMPORTING "BOLT
                e_funcname = lv_bolt_fm_name. "BOLT
            ls_bolt_docparams-langu = sy-langu. "BOLT
            CALL FUNCTION lv_bolt_fm_name "BOLT
              EXPORTING "BOLT
                /1bcdwb/docparams   = ls_bolt_docparams "BOLT
                c_name1             = c_name1 "BOLT
                c_ort01             = c_ort01 "BOLT
                landx50             = landx50 "BOLT
                c_stras             = c_stras "BOLT
                c_pstlz             = c_pstlz "BOLT
                v_flag              = v_flag "BOLT
                v1_fkart            = v1_fkart "BOLT
                v1_vbeln            = v1_vbeln "BOLT
                v2_bezei            = v2_bezei "BOLT
                v1_waerk            = v1_waerk "BOLT
              TABLES "BOLT
                it_vbrp             = it_vbrp "BOLT
              EXCEPTIONS "BOLT
                usage_error         = 1 "BOLT
                system_error        = 2 "BOLT
                internal_error      = 3 "BOLT
                OTHERS              = 4. "BOLT
            IF sy-subrc <> 0. "BOLT
              MESSAGE |YCREDITNOTEFORM_ADT: output error { sy-subrc }| TYPE 'S' DISPLAY LIKE 'E'. "BOLT
            ENDIF. "BOLT
            CATCH cx_fp_api_repository cx_fp_api_usage cx_fp_api_internal INTO DATA(lo_bolt_fp_error). "BOLT
            MESSAGE lo_bolt_fp_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'. "BOLT
          ENDTRY. "BOLT
          CALL FUNCTION 'FP_JOB_CLOSE' "BOLT
            EXCEPTIONS "BOLT
              OTHERS = 1. "BOLT
        ENDIF. "BOLT
      ELSE. "BOLT
      CALL FUNCTION lv_fname
        EXPORTING
          c_name1  = c_name1
          c_ort01  = c_ort01
*         C_LAND1  = C_LAND1
          landx50  = landx50
          c_stras  = c_stras
          c_pstlz  = c_pstlz
          v_flag   = v_flag
          v1_fkart = v1_fkart
          v1_vbeln = v1_vbeln
          v2_bezei = v2_bezei
          v1_waerk = v1_waerk
        TABLES
          it_vbrp  = it_vbrp.
      ENDIF. "BOLT
* BOLT end of change


    ELSE.

      CALL FUNCTION lv_fname
        EXPORTING
          control_parameters = w_control
          output_options     = g_s_output
          c_name1            = c_name1
          c_ort01            = c_ort01
*         C_LAND1            = C_LAND1
          landx50            = landx50
          c_stras            = c_stras
          c_pstlz            = c_pstlz
          v_flag             = v_flag
          v1_fkart           = v1_fkart
          v1_vbeln           = v1_vbeln
          v2_bezei           = v2_bezei
          v1_waerk           = v1_waerk
        IMPORTING
          job_output_info    = lt_otf_from
        TABLES
          it_vbrp            = it_vbrp.

      IF sy-subrc = 0.
        APPEND LINES OF lt_otf_from-otfdata TO gt_otfdata[].
        CLEAR  lt_otf_from.
        CLEAR : w_control, g_s_output, c_name1, c_ort01, landx50, c_stras, c_pstlz, v_flag, v1_fkart, v1_vbeln, v2_bezei, v1_waerk.
        REFRESH it_vbrp.
      ENDIF.

    ENDIF.
  ENDIF.

  IF gv_flag IS NOT INITIAL.                                     "Added by kalyan kumar
    IF gt_otfdata[] IS INITIAL.

      gv_ind = 3.

    ELSE.

      DATA : lv_xstring     TYPE xstring,
             lt_attch       TYPE solix_tab,
             lv_attach_name TYPE sood-objdes.

      CALL FUNCTION 'CONVERT_OTF'
        EXPORTING
          format                = 'PDF'
          max_linewidth         = 132
        IMPORTING
          bin_filesize          = gv_len_in
          bin_file              = lv_xstring
        TABLES
          otf                   = gt_otfdata
          lines                 = gt_lines
        EXCEPTIONS
          err_max_linewidth     = 1
          err_format            = 2
          err_conv_not_possible = 3
          err_bad_otf           = 4
          OTHERS                = 5.
      IF sy-subrc EQ 0.
        REFRESH : gt_otfdata, gt_lines.
      ENDIF.
      " Convert string to Solix
      CALL METHOD cl_document_bcs=>xstring_to_solix
        EXPORTING
          ip_xstring = lv_xstring                " XSTRING
        RECEIVING
          rt_solix   = lt_attch.                 " SOLIX Table

      IF lt_attch IS NOT INITIAL.
        gv_value = 'X'.
      ENDIF.

      lv_attach_name = |Invoice - { nast-objky ALPHA = OUT } |.

      go_dcument->add_attachment(
        EXPORTING
          i_attachment_type     = 'PDF'                 " Document Class for Attachment
          i_attachment_subject  = lv_attach_name        " Attachment Title
          i_att_content_hex     = lt_attch              " Content (Binary)
      ).
    ENDIF.
  ENDIF.

ENDFORM.                    " PRINT_DATA
*&---------------------------------------------------------------------*
*& Form send_email
*&---------------------------------------------------------------------*
*& text
*&---------------------------------------------------------------------*
*& -->  p1        text
*& <--  p2        text
*&---------------------------------------------------------------------*
FORM send_email .

  DATA : lo_sender      TYPE REF TO cl_cam_address_bcs,
         lo_recipient   TYPE REF TO if_recipient_bcs,
         lv_sent_to_all TYPE os_boolean.
  CONSTANTS lc_param TYPE sychar30 VALUE 'ZDMS_SENDER_ADDRESS'.

  SELECT SINGLE value1  FROM zab_dcp_param INTO ( gv_sender_email )
                                           WHERE param1 = lc_param.
  IF sy-subrc EQ 0.
    "Email FROM..
    lo_sender = cl_cam_address_bcs=>create_internet_address( gv_sender_email ).

    "Add sender to send request
    TRY.
        CALL METHOD go_send_request->set_sender
          EXPORTING
            i_sender = lo_sender.
      CATCH cx_address_bcs  INTO DATA(lo_address_bcs).
    ENDTRY.
  ENDIF.

**    Recipient mail ID
  SELECT SINGLE adrnr     FROM kna1 INTO @DATA(lv_adrnr) WHERE kunnr      = @gv_kunnr.
  IF sy-subrc EQ 0.
    SELECT SINGLE smtp_addr FROM adr6 INTO @DATA(lv_recep) WHERE addrnumber = @lv_adrnr.
  ENDIF.

  IF lv_recep IS NOT INITIAL.
    TRY.
        lo_recipient = cl_cam_address_bcs=>create_internet_address( lv_recep ).
      CATCH cx_address_bcs  INTO lo_address_bcs.
    ENDTRY.
    TRY.
        go_send_request->add_recipient( i_recipient = lo_recipient
                                       i_express = 'X'    ).
      CATCH cx_send_req_bcs INTO DATA(lo_send_req_bcs).
    ENDTRY.
    TRY.
        CALL METHOD go_send_request->send(
          EXPORTING
            i_with_error_screen = 'X'
          RECEIVING
            result              = lv_sent_to_all ).

      CATCH cx_send_req_bcs INTO lo_send_req_bcs.
    ENDTRY.
    IF lv_sent_to_all = 'X'.
      COMMIT WORK.
      gv_ind = 1.                        "Sent successfully
    ENDIF.

  ELSE.
    gv_ind = 2.                          "Recipient mail ID is not available
  ENDIF.



ENDFORM.
*&---------------------------------------------------------------------*
*& Form mail_body
*&---------------------------------------------------------------------*
*& text
*&---------------------------------------------------------------------*
*& -->  p1        text
*& <--  p2        text
*&---------------------------------------------------------------------*
FORM mail_body .

  DATA : lv_message_text TYPE string,
         lv_thead        LIKE thead,
         lv_html         TYPE string,
         lt_tline        TYPE TABLE OF tline.
  CONSTANTS : lc_html TYPE char03 VALUE 'HTM',
              lc_text TYPE thead-tdname VALUE 'ZDCP_EMAIL_DISCLAIMER'.

**    Fetching disclaimer text
  CLEAR : gs_doc_head, gv_disclaimer.
  REFRESH gt_text.

  CALL FUNCTION 'READ_TEXT'
    EXPORTING
      id                      = 'ST'
      language                = sy-langu
      name                    = lc_text
      object                  = 'TEXT'
    IMPORTING
      header                  = lv_thead
    TABLES
      lines                   = lt_tline
    EXCEPTIONS
      id                      = 1
      language                = 2
      name                    = 3
      not_found               = 4
      object                  = 5
      reference_check         = 6
      wrong_access_to_archive = 7
      OTHERS                  = 8.
  IF sy-subrc <> 0.
* Implement suitable error handling here
  ENDIF.

  lv_html = |<hr> <font size="1" color="grey">|.

  LOOP AT lt_tline ASSIGNING FIELD-SYMBOL(<lfs_tline>).
    IF <lfs_tline>-tdformat = '/'.
      lv_html = |{ lv_html } | & |<P>|.
    ENDIF.
    lv_html = |{ lv_html } | & |{ <lfs_tline>-tdline }|.
  ENDLOOP.

  lv_html = |{ lv_html } | & |<P><hr>|.

  gt_text       = lt_tline.
  gs_doc_head   = lv_thead.
  gv_disclaimer = lv_html .

* Attachment
  lv_message_text = '<html><body style="font-family:Arial;">'.

* Create Message Body Title and Description
  lv_message_text = |{ lv_message_text } | &
                    |<P>Dear Customer,<P>| &
                    |<P><P>|.

  lv_message_text = |{ lv_message_text } | &
                    |If you have any queries with this document, Please contact us via the appropriate channels. | &&
                    |<P><P> Thanks & Regards,<BR> Dangote Team.<BR><BR><BR>|.

  lv_message_text = |{ lv_message_text }| && |{ gv_disclaimer }|.

  lv_message_text = lv_message_text && '</body></html>'.

  gv_subject = |Invoice - { gv_vbeln ALPHA = OUT } |.

  go_dcument = cl_document_bcs=>create_document(
                  i_type    = gc_html
                  i_text    = cl_bcs_convert=>string_to_soli( iv_string = lv_message_text )
                  i_subject = gv_subject ).
  "Create send request
  go_send_request = cl_bcs=>create_persistent( ).

  "Add document to send request
  CALL METHOD go_send_request->set_document( go_dcument ).
ENDFORM.
